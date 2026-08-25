import { contextBridge, ipcRenderer } from 'electron';
import {
  Customer,
  Khata,
  Transaction,
  Payment,
  KhataSummary,
  KhataHistoryItem,
  KhataHistoryFilter,
  CreateCustomerInput,
  CreateTransactionInput,
  CreatePaymentInput,
  IPCResponse
} from '../src/types';

export const electronAPI = {
  // Database Path & Location
  getDbPath: (): Promise<IPCResponse<string>> => ipcRenderer.invoke('db:get-path'),
  selectDbLocation: (): Promise<IPCResponse<string | null>> => ipcRenderer.invoke('db:select-location'),
  changeDbLocation: (newPath: string): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('db:change-location', newPath),

  // Customer APIs
  createCustomer: (input: CreateCustomerInput): Promise<IPCResponse<Customer>> =>
    ipcRenderer.invoke('customer:create', input),
  getCustomer: (id: number): Promise<IPCResponse<Customer | null>> =>
    ipcRenderer.invoke('customer:get', id),
  getCustomers: (searchQuery?: string): Promise<IPCResponse<Customer[]>> =>
    ipcRenderer.invoke('customer:get-all', searchQuery),
  updateCustomer: (id: number, input: Partial<CreateCustomerInput>): Promise<IPCResponse<Customer>> =>
    ipcRenderer.invoke('customer:update', id, input),
  deleteCustomer: (id: number): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('customer:delete', id),

  // Khata APIs
  getKhataByCustomer: (customerId: number): Promise<IPCResponse<Khata | null>> =>
    ipcRenderer.invoke('khata:get-by-customer', customerId),
  getCustomerKhata: (customerId: number): Promise<IPCResponse<Khata | null>> =>
    ipcRenderer.invoke('khata:get-by-customer', customerId),
  getKhataBalance: (khataId: number): Promise<IPCResponse<number>> =>
    ipcRenderer.invoke('khata:get-balance', khataId),
  getKhataSummary: (khataId: number): Promise<IPCResponse<KhataSummary>> =>
    ipcRenderer.invoke('khata:get-summary', khataId),
  getKhataHistory: (khataId: number, filter?: KhataHistoryFilter): Promise<IPCResponse<KhataHistoryItem[]>> =>
    ipcRenderer.invoke('khata:get-history', khataId, filter),
  getDashboardStats: (todayDateStr?: string): Promise<IPCResponse<any>> =>
    ipcRenderer.invoke('dashboard:get-stats', todayDateStr),

  // Transaction APIs
  createTransaction: (input: CreateTransactionInput): Promise<IPCResponse<Transaction>> =>
    ipcRenderer.invoke('transaction:create', input),
  updateTransaction: (id: number, input: CreateTransactionInput): Promise<IPCResponse<Transaction>> =>
    ipcRenderer.invoke('transaction:update', { id, input }),
  getTransaction: (id: number): Promise<IPCResponse<Transaction | null>> =>
    ipcRenderer.invoke('transaction:get', id),
  getTransactions: (khataId: number): Promise<IPCResponse<Transaction[]>> =>
    ipcRenderer.invoke('transaction:get-all', khataId),
  deleteTransaction: (id: number): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('transaction:delete', id),

  // Payment APIs
  createPayment: (input: CreatePaymentInput): Promise<IPCResponse<Payment>> =>
    ipcRenderer.invoke('payment:create', input),
  updatePayment: (id: number, input: CreatePaymentInput): Promise<IPCResponse<Payment>> =>
    ipcRenderer.invoke('payment:update', { id, input }),
  getPayments: (khataId: number): Promise<IPCResponse<Payment[]>> =>
    ipcRenderer.invoke('payment:get-all', khataId),
  deletePayment: (id: number): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('payment:delete', id),

  // Printing
  printReceipt: (receiptData: any): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('print:receipt', receiptData),
  exportReportPDF: (reportData: any): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('print:export-pdf', reportData),
  exportCustomerReportPDF: (customerReportData: any): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('print:export-customer-pdf', customerReportData),

  // Backup & Restore APIs (Phase 8 & 9)
  selectBackupDestination: (): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('backup:select-destination'),
  selectDefaultBackupLocation: (): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('backup:select-default-location'),
  selectRestoreFile: (): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('backup:select-file'),
  createBackup: (targetPath: string): Promise<IPCResponse<any>> =>
    ipcRenderer.invoke('backup:create', targetPath),
  validateBackup: (filePath: string): Promise<IPCResponse<any>> =>
    ipcRenderer.invoke('backup:validate', filePath),
  getLastBackupInfo: (): Promise<IPCResponse<any>> =>
    ipcRenderer.invoke('backup:get-last'),
  restoreBackup: (filePath: string): Promise<IPCResponse<any>> =>
    ipcRenderer.invoke('backup:restore', filePath),
  relaunchApp: (): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('app:relaunch'),

  // Settings APIs (Phase 9)
  getSettings: (): Promise<IPCResponse<Record<string, string>>> =>
    ipcRenderer.invoke('settings:get'),
  saveSettings: (newSettings: Record<string, string>): Promise<IPCResponse<Record<string, string>>> =>
    ipcRenderer.invoke('settings:save', newSettings),
  resetSettings: (): Promise<IPCResponse<Record<string, string>>> =>
    ipcRenderer.invoke('settings:reset'),

  // Authentication APIs (Phase 11.5)
  login: (email: string, password: string): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('auth:login', { email, password }),
  logout: (): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('auth:logout'),
  checkSession: (): Promise<IPCResponse<boolean>> =>
    ipcRenderer.invoke('auth:check-session'),

  // Branding Logo Upload & Reset APIs (Phase 11.5)
  selectLogoFile: (): Promise<IPCResponse<string | null>> =>
    ipcRenderer.invoke('branding:select-logo'),
  resetLogo: (): Promise<IPCResponse<Record<string, string>>> =>
    ipcRenderer.invoke('branding:reset-logo')
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
