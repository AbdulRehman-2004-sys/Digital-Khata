import { DatabaseConnection } from '../connection';
import { CustomerRepository } from '../repositories/customerRepository';
import { KhataRepository } from '../repositories/khataRepository';
import { TransactionRepository } from '../repositories/transactionRepository';
import { PaymentRepository } from '../repositories/paymentRepository';
import { rupeesToPaisa, paisaToRupees } from '../calculations';
import {
  Customer,
  Khata,
  Transaction,
  Payment,
  KhataSummary,
  KhataHistoryItem,
  KhataHistoryFilter,
  DashboardStats,
  CreateCustomerInput,
  CreateTransactionInput,
  CreatePaymentInput
} from '../../../types';

export class KhataService {
  private dbConn: DatabaseConnection;
  private customerRepo: CustomerRepository;
  private khataRepo: KhataRepository;
  private transactionRepo: TransactionRepository;
  private paymentRepo: PaymentRepository;

  constructor(dbConn: DatabaseConnection) {
    this.dbConn = dbConn;
    this.customerRepo = new CustomerRepository(dbConn);
    this.khataRepo = new KhataRepository(dbConn);
    this.transactionRepo = new TransactionRepository(dbConn);
    this.paymentRepo = new PaymentRepository(dbConn);
  }

  // --- Customer APIs ---
  public createCustomer(input: CreateCustomerInput): Customer {
    return this.customerRepo.createCustomer(input);
  }

  public getCustomer(id: number): Customer | null {
    const customer = this.customerRepo.getCustomer(id);
    if (!customer) return null;

    const summary = this.khataRepo.getKhataSummary(customer.khataId!);
    return {
      ...customer,
      totalCredit: summary.totalTransactions,
      totalPaid: summary.totalPayments,
      outstandingBalance: summary.outstandingBalance
    };
  }

  public getCustomers(searchQuery?: string): Customer[] {
    const customers = this.customerRepo.getCustomers(searchQuery);
    return customers.map(c => {
      if (!c.khataId) return c;
      const summary = this.khataRepo.getKhataSummary(c.khataId);
      return {
        ...c,
        totalCredit: summary.totalTransactions,
        totalPaid: summary.totalPayments,
        outstandingBalance: summary.outstandingBalance
      };
    });
  }

  public updateCustomer(id: number, input: Partial<CreateCustomerInput>): Customer {
    return this.customerRepo.updateCustomer(id, input);
  }

  public deleteCustomer(id: number): boolean {
    return this.customerRepo.deleteCustomer(id);
  }

  // --- Khata APIs ---
  public getKhataByCustomer(customerId: number): Khata | null {
    const khata = this.khataRepo.getKhataByCustomer(customerId);
    if (!khata) return null;
    const customer = this.getCustomer(customerId);
    return {
      ...khata,
      customer: customer || undefined
    };
  }

  public getKhataBalance(khataId: number): number {
    return this.khataRepo.getKhataSummary(khataId).outstandingBalance;
  }

  public getKhataSummary(khataId: number): KhataSummary {
    return this.khataRepo.getKhataSummary(khataId);
  }

  public getDashboardStats(todayDateStr?: string): DashboardStats {
    return this.khataRepo.getDashboardStats(todayDateStr);
  }

  // --- Transaction APIs ---
  public createTransaction(input: CreateTransactionInput): Transaction {
    return this.transactionRepo.createTransaction(input);
  }

  public getTransaction(id: number): Transaction | null {
    return this.transactionRepo.getTransaction(id);
  }

  public getTransactions(khataId: number): Transaction[] {
    return this.transactionRepo.getTransactionsByKhata(khataId);
  }

  public deleteTransaction(id: number): boolean {
    return this.transactionRepo.deleteTransaction(id);
  }

  public updateTransaction(id: number, input: CreateTransactionInput): Transaction {
    return this.transactionRepo.updateTransaction(id, input);
  }

  // --- Payment APIs ---
  public createPayment(input: CreatePaymentInput): Payment {
    return this.paymentRepo.createPayment(input);
  }

  public getPayments(khataId: number): Payment[] {
    return this.paymentRepo.getPaymentsByKhata(khataId);
  }

  public deletePayment(id: number): boolean {
    return this.paymentRepo.deletePayment(id);
  }

  public updatePayment(id: number, input: CreatePaymentInput): Payment {
    return this.paymentRepo.updatePayment(id, input);
  }

  // --- Khata History API ---
  public getKhataHistory(khataId: number, filter?: KhataHistoryFilter): KhataHistoryItem[] {
    const transactions = this.transactionRepo.getTransactionsByKhata(khataId);
    const payments = this.paymentRepo.getPaymentsByKhata(khataId);

    const rawItems: KhataHistoryItem[] = [
      ...transactions.map(t => ({
        id: t.id,
        type: 'CREDIT' as const,
        date: t.date,
        createdAt: t.createdAt,
        amount: t.subtotal,
        runningBalance: 0,
        transaction: t
      })),
      ...payments.map(p => ({
        id: p.id,
        type: 'PAYMENT' as const,
        date: p.date,
        createdAt: p.createdAt,
        amount: p.amount,
        runningBalance: 0,
        payment: p
      }))
    ];

    // Sort chronologically (oldest first)
    rawItems.sort((a, b) => {
      const dayA = a.date.slice(0, 10);
      const dayB = b.date.slice(0, 10);
      if (dayA !== dayB) return dayA.localeCompare(dayB);

      // On the same day: CREDIT (+) comes first chronologically, then PAYMENT (-)
      if (a.type !== b.type) {
        return a.type === 'CREDIT' ? -1 : 1;
      }

      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (timeA !== timeB) return timeA - timeB;

      return a.id - b.id;
    });

    // Accumulate running balance chronologically
    let currentBalancePaisa = 0;
    for (const item of rawItems) {
      const itemAmountPaisa = rupeesToPaisa(item.amount);
      if (item.type === 'CREDIT') {
        currentBalancePaisa += itemAmountPaisa;
      } else {
        currentBalancePaisa -= itemAmountPaisa;
      }
      item.runningBalance = paisaToRupees(currentBalancePaisa);
    }

    // Apply optional date filtering
    let filteredItems = rawItems;
    if (filter?.dateRange === 'TODAY') {
      const today = new Date().toISOString().slice(0, 10);
      filteredItems = rawItems.filter(item => item.date.slice(0, 10) === today);
    } else if (filter?.dateRange === 'CUSTOM' && filter.fromDate && filter.toDate) {
      filteredItems = rawItems.filter(item => {
        const itemD = item.date.slice(0, 10);
        return itemD >= filter.fromDate! && itemD <= filter.toDate!;
      });
    }

    // Return newest entries first for UI timeline
    return [...filteredItems].reverse();
  }
}
