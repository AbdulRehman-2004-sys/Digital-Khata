export interface Customer {
  id: number;
  name: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
  khataId?: number;
  totalCredit: number;
  totalPaid: number;
  outstandingBalance: number;
}

export interface Khata {
  id: number;
  customerId: number;
  createdAt: string;
  updatedAt: string;
  customer?: Customer;
}

export interface TransactionItem {
  id?: number;
  transactionId?: number;
  itemName: string;
  quantity: number;
  unitPrice: number; // In Rupees (user-facing)
  total: number;     // In Rupees (user-facing)
}

export interface Transaction {
  id: number;
  khataId?: number;
  customerId?: number;
  date: string;
  subtotal: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  items?: TransactionItem[];
  paymentReceived?: number;
}

export interface Payment {
  id: number;
  khataId?: number;
  customerId?: number;
  transactionId?: number | null;
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface KhataSummary {
  totalTransactions: number;
  totalPayments: number;
  outstandingBalance: number;
}

export interface KhataHistoryItem {
  id: number;
  type: 'CREDIT' | 'PAYMENT';
  date: string;
  createdAt: string;
  amount: number;
  runningBalance: number;
  transaction?: Transaction;
  payment?: Payment;
}

export interface KhataHistoryFilter {
  dateRange?: 'ALL' | 'TODAY' | 'CUSTOM';
  fromDate?: string;
  toDate?: string;
}

export interface ShopSettings {
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  dbPath: string;
  autoBackupOnExit: boolean;
}

export interface DashboardStats {
  totalCustomers: number;
  totalOutstanding: number;
  todayTransactionsSubtotal: number;
  todayTransactionsCount: number;
  todayPaymentsAmount: number;
  todayPaymentsCount: number;
}

export interface IPCResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface BackupMetadata {
  createdAt: string;
  appVersion: string;
  schemaVersion: string;
  totalCustomers: number;
  totalOutstanding: number;
  totalTransactions: number;
  totalPayments: number;
  filePath: string;
  fileSizeBytes: number;
}

export interface BackupValidationResult {
  isValid: boolean;
  error?: string;
  metadata?: BackupMetadata;
}

export interface RestoreResult {
  success: boolean;
  error?: string;
  restoredMetadata?: BackupMetadata;
}

export interface LastBackupInfo {
  date: string | null;
  location: string | null;
  status: string | null;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
}

export interface CreateTransactionItemInput {
  itemName: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateTransactionInput {
  khataId?: number;
  customerId?: number;
  date: string;
  notes?: string;
  items: CreateTransactionItemInput[];
  paymentAmount?: number;
}

export interface CreatePaymentInput {
  khataId?: number;
  customerId?: number;
  transactionId?: number;
  amount: number;
  date: string;
  notes?: string;
}

export interface BrandingConfig {
  shopName: string;
  shopLogo: string;
  isDefaultLogo: boolean;
}

export interface AuthSession {
  isAuthenticated: boolean;
  userEmail?: string;
}

