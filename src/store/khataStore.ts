import { create } from 'zustand';
import { Customer, Transaction, Payment, DashboardStats, CreateTransactionInput, CreatePaymentInput, KhataHistoryItem, KhataHistoryFilter, BackupMetadata, LastBackupInfo } from '../types';
import { formatCurrency } from '../utils/currencyFormatter';

declare global {
  interface Window {
    electronAPI: any;
  }
}

export type ActiveTab = 'dashboard' | 'customers' | 'khata' | 'reports' | 'backup' | 'settings';

interface KhataStore {
  // Navigation & View state
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedCustomerId: number | null;
  setSelectedCustomerId: (id: number | null) => void;

  // DB Path state
  dbPath: string;
  isDbConnected: boolean;
  dbError: string | null;

  // Data states
  customers: Customer[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  activeKhata: {
    customer: Customer | null;
    transactions: (Transaction & { items: any[]; paymentReceived?: number })[];
    payments: Payment[];
  } | null;

  khataHistory: KhataHistoryItem[];
  historyFilter: KhataHistoryFilter;
  setHistoryFilter: (filter: KhataHistoryFilter) => void;
  fetchKhataHistory: (khataId: number, filter?: KhataHistoryFilter) => Promise<void>;

  dashboardStats: DashboardStats | null;
  settings: Record<string, string>;

  // Backup & Restore State (Phase 8)
  lastBackupInfo: LastBackupInfo | null;
  pendingRestoreMetadata: BackupMetadata | null;
  pendingRestoreFilePath: string | null;
  isRestoreModalOpen: boolean;
  setRestoreModalOpen: (open: boolean) => void;

  // Loading & Global notification states
  isLoading: boolean;
  error: string | null;
  successMessage: string | null;
  setError: (err: string | null) => void;
  setSuccessMessage: (msg: string | null) => void;

  // Modals state
  isAddCustomerOpen: boolean;
  setAddCustomerOpen: (open: boolean) => void;
  isAddTransactionOpen: boolean;
  setAddTransactionOpen: (open: boolean) => void;
  isAddPaymentOpen: boolean;
  setAddPaymentOpen: (open: boolean) => void;
  editingCustomer: Customer | null;
  setEditingCustomer: (customer: Customer | null) => void;
  editingTransaction: Transaction | null;
  setEditingTransaction: (transaction: Transaction | null) => void;
  editingPayment: Payment | null;
  setEditingPayment: (payment: Payment | null) => void;
  updateTransaction: (id: number, input: CreateTransactionInput) => Promise<boolean>;
  updatePayment: (id: number, input: CreatePaymentInput) => Promise<boolean>;

  // Authentication & Session State (Phase 11.5)
  isAuthenticated: boolean;
  isSplashLoading: boolean;
  loginError: string | null;
  isLoggingIn: boolean;
  setSplashLoading: (loading: boolean) => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;

  // Centralized Branding Single Source of Truth Action (Phase 11.5)
  changeLogo: () => Promise<boolean>;
  resetLogoToDefault: () => Promise<boolean>;

  // Store actions
  fetchDbPath: () => Promise<void>;
  changeDbPath: (newPath: string) => Promise<boolean>;
  fetchCustomers: (query?: string) => Promise<void>;
  fetchCustomerKhata: (customerId: number) => Promise<void>;
  fetchDashboardStats: () => Promise<void>;
  fetchSettings: () => Promise<void>;
  fetchLastBackupInfo: () => Promise<void>;

  addCustomer: (name: string, phone: string) => Promise<Customer | null>;
  updateCustomer: (id: number, name: string, phone: string) => Promise<Customer | null>;
  deleteCustomer: (id: number) => Promise<boolean>;

  addTransaction: (input: CreateTransactionInput) => Promise<boolean>;
  deleteTransaction: (id: number) => Promise<boolean>;
  addPayment: (customerId: number, amount: number, date: string, notes?: string, transactionId?: number) => Promise<boolean>;
  deletePayment: (id: number) => Promise<boolean>;

  updateSetting: (key: string, value: string) => Promise<boolean>;
  saveSettings: (newSettings: Record<string, string>) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  selectDefaultBackupLocation: () => Promise<string | null>;
  formatMoney: (amount: number | null | undefined) => string;
  backupDatabase: () => Promise<boolean>;
  selectRestoreFileAndValidate: () => Promise<BackupMetadata | null>;
  confirmRestore: () => Promise<boolean>;
  relaunchApp: () => Promise<void>;
  printReceipt: (type: 'TRANSACTION' | 'PAYMENT' | 'STATEMENT', customer: Customer, transaction?: any, payment?: any) => Promise<boolean>;
}

export const useKhataStore = create<KhataStore>((set, get) => ({
  activeTab: 'customers',
  setActiveTab: (tab) => {
    if (tab === 'customers') {
      set({ activeTab: tab, selectedCustomerId: null });
    } else {
      set({ activeTab: tab });
    }
  },
  selectedCustomerId: null,
  setSelectedCustomerId: (id) => {
    set({ selectedCustomerId: id, activeTab: 'customers' });
    if (id) {
      get().fetchCustomerKhata(id);
    }
  },

  dbPath: '',
  isDbConnected: true,
  dbError: null,

  customers: [],
  searchQuery: '',
  setSearchQuery: (query) => {
    set({ searchQuery: query });
    get().fetchCustomers(query);
  },

  activeKhata: null,
  khataHistory: [],
  historyFilter: { dateRange: 'ALL' },
  setHistoryFilter: (filter) => {
    set({ historyFilter: filter });
    const activeKhata = get().activeKhata;
    if (activeKhata?.customer?.khataId) {
      get().fetchKhataHistory(activeKhata.customer.khataId, filter);
    }
  },
  dashboardStats: null,
  settings: {},

  lastBackupInfo: null,
  pendingRestoreMetadata: null,
  pendingRestoreFilePath: null,
  isRestoreModalOpen: false,
  setRestoreModalOpen: (open) => set({ isRestoreModalOpen: open }),

  isLoading: false,
  error: null,
  successMessage: null,
  setError: (err) => set({ error: err }),
  setSuccessMessage: (msg) => set({ successMessage: msg }),

  isAddCustomerOpen: false,
  setAddCustomerOpen: (open) => set({ isAddCustomerOpen: open }),
  isAddTransactionOpen: false,
  setAddTransactionOpen: (open) => set({ isAddTransactionOpen: open, editingTransaction: open ? get().editingTransaction : null }),
  isAddPaymentOpen: false,
  setAddPaymentOpen: (open) => set({ isAddPaymentOpen: open, editingPayment: open ? get().editingPayment : null }),
  editingCustomer: null,
  setEditingCustomer: (customer) => set({ editingCustomer: customer }),
  editingTransaction: null,
  setEditingTransaction: (transaction) => set({ editingTransaction: transaction, isAddTransactionOpen: !!transaction }),
  editingPayment: null,
  setEditingPayment: (payment) => set({ editingPayment: payment, isAddPaymentOpen: !!payment }),

  fetchDbPath: async () => {
    try {
      const res = await window.electronAPI.getDbPath();
      if (res && res.success && typeof res.data === 'string') {
        set({ dbPath: res.data || 'khata.db', isDbConnected: true, dbError: null });
      } else {
        set({ isDbConnected: true, dbError: null });
      }
    } catch (e: any) {
      console.error('fetchDbPath error:', e);
      set({ isDbConnected: true, dbError: null });
    }
  },

  changeDbPath: async (newPath: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.changeDbLocation(newPath);
      if (res.success) {
        set({ dbPath: newPath, isDbConnected: true, dbError: null, successMessage: 'Database location updated successfully.' });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        return true;
      } else {
        set({ error: res.error || 'Failed to update database location' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  fetchCustomers: async (query?: string) => {
    const search = query !== undefined ? query : get().searchQuery;
    try {
      const res = await window.electronAPI.getCustomers(search);
      if (res.success && res.data) {
        set({ customers: res.data, isDbConnected: true, dbError: null });
      } else if (res.error) {
        set({ isDbConnected: false, dbError: res.error });
      }
    } catch (e: any) {
      set({ isDbConnected: false, dbError: e.message });
    }
  },

  fetchCustomerKhata: async (customerId: number) => {
    try {
      const res = await window.electronAPI.getCustomerKhata(customerId);
      if (res.success && res.data) {
        set({ activeKhata: res.data, isDbConnected: true, dbError: null });
        const khataId = res.data.customer?.khataId || res.data.id;
        if (khataId) {
          await get().fetchKhataHistory(khataId);
        }
      } else {
        set({ error: res.error || 'Failed to fetch customer Khata' });
      }
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  fetchKhataHistory: async (khataId: number, filter?: KhataHistoryFilter) => {
    const f = filter || get().historyFilter;
    try {
      const res = await window.electronAPI.getKhataHistory(khataId, f);
      if (res.success && res.data) {
        set({ khataHistory: res.data });
      }
    } catch (e: any) {
      console.error('Failed to fetch Khata history:', e);
    }
  },

  fetchDashboardStats: async () => {
    try {
      const res = await window.electronAPI.getDashboardStats();
      if (res.success && res.data) {
        set({ dashboardStats: res.data, isDbConnected: true, dbError: null });
      } else if (res.error) {
        set({ isDbConnected: false, dbError: res.error });
      }
    } catch (e: any) {
      console.error('Failed to load stats:', e);
    }
  },

  fetchSettings: async () => {
    try {
      const res = await window.electronAPI.getSettings();
      if (res.success && res.data) {
        set({ settings: res.data });
      }
    } catch (e: any) {
      console.error('Failed to load settings:', e);
    }
  },

  addCustomer: async (name: string, phone: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.createCustomer({ name, phone });
      if (res.success && res.data) {
        set({ successMessage: `Customer "${name}" added successfully.` });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        return res.data;
      } else {
        set({ error: res.error || 'Failed to add customer' });
        return null;
      }
    } catch (e: any) {
      set({ error: e.message });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  updateCustomer: async (id: number, name: string, phone: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.updateCustomer(id, { name, phone });
      if (res.success && res.data) {
        set({ successMessage: `Customer updated successfully.` });
        await get().fetchCustomers();
        if (get().selectedCustomerId === id) {
          await get().fetchCustomerKhata(id);
        }
        return res.data;
      } else {
        set({ error: res.error || 'Failed to update customer' });
        return null;
      }
    } catch (e: any) {
      set({ error: e.message });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  deleteCustomer: async (id: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.deleteCustomer(id);
      if (res.success) {
        set({ successMessage: 'Customer deleted successfully.' });
        if (get().selectedCustomerId === id) {
          set({ selectedCustomerId: null, activeKhata: null });
        }
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        return true;
      } else {
        set({ error: res.error || 'Failed to delete customer' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  addTransaction: async (input: CreateTransactionInput) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.createTransaction(input);
      if (res.success) {
        set({ successMessage: 'Transaction created successfully!' });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId === input.customerId) {
          await get().fetchCustomerKhata(input.customerId);
        }
        return true;
      } else {
        set({ error: res.error || 'Failed to record transaction' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  addPayment: async (customerId: number, amount: number, date: string, notes?: string, transactionId?: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.createPayment({ customerId, amount, date, notes, transactionId });
      if (res.success) {
        set({ successMessage: `Payment of Rs. ${amount.toLocaleString()} recorded successfully!` });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId === customerId) {
          await get().fetchCustomerKhata(customerId);
        }
        return true;
      } else {
        set({ error: res.error || 'Failed to record payment' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  updateTransaction: async (id: number, input: CreateTransactionInput) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.updateTransaction(id, input);
      if (res.success) {
        set({ successMessage: 'Transaction updated successfully!', editingTransaction: null, isAddTransactionOpen: false });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId) {
          await get().fetchCustomerKhata(get().selectedCustomerId!);
        }
        return true;
      } else {
        set({ error: res.error || 'Failed to update transaction' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  updatePayment: async (id: number, input: CreatePaymentInput) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.updatePayment(id, input);
      if (res.success) {
        set({ successMessage: 'Payment updated successfully!', editingPayment: null, isAddPaymentOpen: false });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId) {
          await get().fetchCustomerKhata(get().selectedCustomerId!);
        }
        return true;
      } else {
        set({ error: res.error || 'Failed to update payment' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  updateSetting: async (key: string, value: string) => {
    try {
      const res = await window.electronAPI.saveSettings({ [key]: value });
      if (res.success && res.data) {
        set({ settings: res.data, successMessage: 'Setting saved.' });
        return true;
      } else {
        set({ error: res.error || 'Failed to update setting' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    }
  },

  saveSettings: async (newSettings: Record<string, string>) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.saveSettings(newSettings);
      if (res.success && res.data) {
        set({ settings: res.data, successMessage: 'Settings saved successfully.' });
        return true;
      } else {
        set({ error: res.error || 'Failed to save settings' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Failed to save settings' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  resetSettings: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.resetSettings();
      if (res.success && res.data) {
        set({ settings: res.data, successMessage: 'Settings reset to defaults successfully.' });
        return true;
      } else {
        set({ error: res.error || 'Failed to reset settings' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Failed to reset settings' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  selectDefaultBackupLocation: async () => {
    try {
      const res = await window.electronAPI.selectDefaultBackupLocation();
      if (res.success && res.data) {
        return res.data;
      }
      return null;
    } catch (e: any) {
      console.error('Failed to select default backup location:', e);
      return null;
    }
  },

  formatMoney: (amount: number | null | undefined) => {
    const symbol = get().settings.currencySymbol || 'Rs.';
    return formatCurrency(amount, symbol);
  },

  fetchLastBackupInfo: async () => {
    try {
      const res = await window.electronAPI.getLastBackupInfo();
      if (res.success && res.data) {
        set({ lastBackupInfo: res.data });
      }
    } catch (e: any) {
      console.error('Failed to fetch last backup info:', e);
    }
  },

  backupDatabase: async () => {
    set({ isLoading: true, error: null });
    try {
      const selectRes = await window.electronAPI.selectBackupDestination();
      if (!selectRes.success || !selectRes.data) {
        set({ isLoading: false });
        return false;
      }

      const targetPath = selectRes.data;
      const backupRes = await window.electronAPI.createBackup(targetPath);
      if (backupRes.success) {
        set({ successMessage: 'Backup created successfully.' });
        await get().fetchLastBackupInfo();
        return true;
      } else {
        set({ error: backupRes.error || 'Backup could not be verified.' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Backup failed.' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  selectRestoreFileAndValidate: async () => {
    set({ isLoading: true, error: null });
    try {
      const selectRes = await window.electronAPI.selectRestoreFile();
      if (!selectRes.success || !selectRes.data) {
        set({ isLoading: false });
        return null;
      }

      const filePath = selectRes.data;
      const valRes = await window.electronAPI.validateBackup(filePath);
      if (valRes.success && valRes.data) {
        set({
          pendingRestoreMetadata: valRes.data,
          pendingRestoreFilePath: filePath,
          isRestoreModalOpen: true
        });
        return valRes.data;
      } else {
        set({ error: valRes.error || 'Invalid or corrupted Khata backup.' });
        return null;
      }
    } catch (e: any) {
      set({ error: e.message || 'Invalid or corrupted Khata backup.' });
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  confirmRestore: async () => {
    const filePath = get().pendingRestoreFilePath;
    if (!filePath) {
      set({ error: 'No backup file selected for restore.' });
      return false;
    }

    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.restoreBackup(filePath);
      if (res.success) {
        set({
          isRestoreModalOpen: false,
          pendingRestoreMetadata: null,
          pendingRestoreFilePath: null,
          successMessage: 'Backup restored successfully. The application will restart.'
        });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        await get().fetchSettings();
        await get().fetchLastBackupInfo();
        if (get().selectedCustomerId) {
          await get().fetchCustomerKhata(get().selectedCustomerId!);
        }
        return true;
      } else {
        set({
          isRestoreModalOpen: false,
          error: res.error || 'Restore failed. Your previous data has been preserved.'
        });
        return false;
      }
    } catch (e: any) {
      set({
        isRestoreModalOpen: false,
        error: e.message || 'Restore failed. Your previous data has been preserved.'
      });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  relaunchApp: async () => {
    try {
      await window.electronAPI.relaunchApp();
    } catch (e: any) {
      console.error('Failed to relaunch app:', e);
    }
  },

  printReceipt: async (type, customer, transaction, payment) => {
    try {
      const settings = get().settings;
      const receiptData = {
        type,
        customer,
        transaction,
        payment,
        shopSettings: settings
      };

      const res = await window.electronAPI.printReceipt(receiptData);
      if (res.success) {
        set({ successMessage: 'Print job sent successfully.' });
        return true;
      } else {
        set({ error: res.error || 'Failed to print' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message });
      return false;
    }
  },

  deleteTransaction: async (id: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.deleteTransaction(id);
      if (res.success) {
        set({ successMessage: 'Transaction deleted successfully.' });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId) {
          await get().fetchCustomerKhata(get().selectedCustomerId!);
        }
        return true;
      } else {
        set({ error: res.error || 'Unable to delete the transaction. Your data has not been changed.' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Unable to delete the transaction. Your data has not been changed.' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  deletePayment: async (id: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.deletePayment(id);
      if (res.success) {
        set({ successMessage: 'Payment deleted successfully.' });
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        if (get().selectedCustomerId) {
          await get().fetchCustomerKhata(get().selectedCustomerId!);
        }
        return true;
      } else {
        set({ error: res.error || 'Unable to delete the payment. Your data has not been changed.' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Unable to delete the payment. Your data has not been changed.' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  // Auth & Session Implementation (Phase 11.5)
  isAuthenticated: false,
  isSplashLoading: true,
  loginError: null,
  isLoggingIn: false,

  setSplashLoading: (loading: boolean) => set({ isSplashLoading: loading }),

  login: async (email: string, password: string) => {
    set({ isLoggingIn: true, loginError: null });
    try {
      const res = await window.electronAPI.login(email, password);
      if (res.success && res.data) {
        set({ isAuthenticated: true, loginError: null });
        await get().fetchSettings();
        await get().fetchCustomers();
        await get().fetchDashboardStats();
        return true;
      } else {
        set({ loginError: res.error || 'Invalid email or password.' });
        return false;
      }
    } catch (e: any) {
      set({ loginError: e.message || 'Authentication error.' });
      return false;
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await window.electronAPI.logout();
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      set({ isAuthenticated: false, activeTab: 'customers' });
    }
  },

  checkSession: async () => {
    try {
      const res = await window.electronAPI.checkSession();
      if (res.success && res.data) {
        set({ isAuthenticated: true });
      } else {
        set({ isAuthenticated: false });
      }
    } catch (e) {
      set({ isAuthenticated: false });
    }
  },

  // Centralized Branding Logo Upload & Reset Implementation (Phase 11.5)
  changeLogo: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.selectLogoFile();
      if (res.success && res.data) {
        const newSettings = { ...get().settings, shopLogo: res.data };
        set({ settings: newSettings, successMessage: 'Shop logo updated successfully.' });
        return true;
      } else if (res.error) {
        set({ error: res.error });
        return false;
      }
      return false;
    } catch (e: any) {
      set({ error: e.message || 'Failed to update shop logo.' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  resetLogoToDefault: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await window.electronAPI.resetLogo();
      if (res.success && res.data) {
        set({ settings: res.data, successMessage: 'Shop logo reset to default.' });
        return true;
      } else {
        set({ error: res.error || 'Failed to reset logo.' });
        return false;
      }
    } catch (e: any) {
      set({ error: e.message || 'Failed to reset logo.' });
      return false;
    } finally {
      set({ isLoading: false });
    }
  }
}));
