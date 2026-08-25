import { DatabaseConnection } from '../connection';
import { Khata, KhataSummary, DashboardStats } from '../../../types';
import { computeKhataSummary, paisaToRupees } from '../calculations';

export class KhataRepository {
  constructor(private dbConn: DatabaseConnection) {}

  public getKhataByCustomer(customerId: number): Khata | null {
    const db = this.dbConn.getDb();
    const stmt = db.prepare(`SELECT id, customer_id, created_at, updated_at FROM khatas WHERE customer_id = ?;`);
    stmt.bind([customerId]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject();
    stmt.free();

    return {
      id: row.id as number,
      customerId: row.customer_id as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  public getKhataById(khataId: number): Khata | null {
    const db = this.dbConn.getDb();
    const stmt = db.prepare(`SELECT id, customer_id, created_at, updated_at FROM khatas WHERE id = ?;`);
    stmt.bind([khataId]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject();
    stmt.free();

    return {
      id: row.id as number,
      customerId: row.customer_id as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string
    };
  }

  /**
   * Calculates Khata summary for a Khata:
   * SUM(transactions.subtotal) - SUM(payments.amount)
   * Values computed internally in integer Paisa, returned in Rupees.
   */
  public getKhataSummary(khataId: number): KhataSummary {
    const db = this.dbConn.getDb();

    const txRes = db.exec(`SELECT COALESCE(SUM(subtotal), 0) FROM transactions WHERE khata_id = ${khataId};`);
    const totalTransactionsPaisa = txRes.length > 0 ? (txRes[0].values[0][0] as number) : 0;

    const payRes = db.exec(`SELECT COALESCE(SUM(amount), 0) FROM payments WHERE khata_id = ${khataId};`);
    const totalPaymentsPaisa = payRes.length > 0 ? (payRes[0].values[0][0] as number) : 0;

    return computeKhataSummary(totalTransactionsPaisa, totalPaymentsPaisa).summaryRupees;
  }

  /**
   * Dashboard Statistics API (Phase 2):
   * Computes Total Customers, Total Outstanding across all customers,
   * Today's Transactions count & subtotal, and Today's Payments count & amount.
   */
  public getDashboardStats(todayDateStr?: string): DashboardStats {
    const db = this.dbConn.getDb();

    // Default to today's local YYYY-MM-DD
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const targetDate = todayDateStr || `${year}-${month}-${day}`;

    // 1. Total Customers
    const custRes = db.exec('SELECT COUNT(*) FROM customers;');
    const totalCustomers = custRes.length > 0 ? (custRes[0].values[0][0] as number) : 0;

    // 2. Total Outstanding (SUM(tx.subtotal) - SUM(payments.amount)) across ALL customers
    const txTotalRes = db.exec('SELECT COALESCE(SUM(subtotal), 0) FROM transactions;');
    const totalTxPaisa = txTotalRes.length > 0 ? (txTotalRes[0].values[0][0] as number) : 0;

    const payTotalRes = db.exec('SELECT COALESCE(SUM(amount), 0) FROM payments;');
    const totalPayPaisa = payTotalRes.length > 0 ? (payTotalRes[0].values[0][0] as number) : 0;

    const totalOutstandingPaisa = totalTxPaisa - totalPayPaisa;

    // 3. Today's Transactions
    let todayTransactionsCount = 0;
    let todayTxSubtotalPaisa = 0;
    try {
      const stmtTx = db.prepare('SELECT COUNT(*), COALESCE(SUM(subtotal), 0) FROM transactions WHERE substr(date, 1, 10) = ?;');
      stmtTx.bind([targetDate]);
      if (stmtTx.step()) {
        const todayTxRow = stmtTx.getAsObject();
        todayTransactionsCount = (todayTxRow['COUNT(*)'] as number) || 0;
        todayTxSubtotalPaisa = (todayTxRow['COALESCE(SUM(subtotal), 0)'] as number) || 0;
      }
      stmtTx.free();
    } catch (_) {}

    // 4. Today's Payments
    let todayPaymentsCount = 0;
    let todayPayAmountPaisa = 0;
    try {
      const stmtPay = db.prepare('SELECT COUNT(*), COALESCE(SUM(amount), 0) FROM payments WHERE substr(date, 1, 10) = ?;');
      stmtPay.bind([targetDate]);
      if (stmtPay.step()) {
        const todayPayRow = stmtPay.getAsObject();
        todayPaymentsCount = (todayPayRow['COUNT(*)'] as number) || 0;
        todayPayAmountPaisa = (todayPayRow['COALESCE(SUM(amount), 0)'] as number) || 0;
      }
      stmtPay.free();
    } catch (_) {}

    return {
      totalCustomers,
      totalOutstanding: paisaToRupees(totalOutstandingPaisa),
      todayTransactionsCount,
      todayTransactionsSubtotal: paisaToRupees(todayTxSubtotalPaisa),
      todayPaymentsCount,
      todayPaymentsAmount: paisaToRupees(todayPayAmountPaisa)
    };
  }
}
