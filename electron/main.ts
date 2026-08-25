import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { DatabaseConnection } from '../src/main/database/connection';
import { KhataService } from '../src/main/database/services/khataService';
import { BackupService, generateBackupFilename } from '../src/main/database/services/backupService';
import { SettingsService } from '../src/main/database/services/settingsService';
import { PrintingService } from '../src/main/services/printing';
import { authService } from '../src/main/services/authService';
import { IPCResponse } from '../src/types';
import { logger } from '../src/main/services/logger';

let mainWindow: BrowserWindow | null = null;
const dbConn = new DatabaseConnection();
const khataService = new KhataService(dbConn);
const backupService = new BackupService(dbConn);
const settingsService = new SettingsService(dbConn);
const printingService = new PrintingService();

const configFilePath = path.join(app.getPath('userData'), 'config.json');

interface AppConfig {
  dbPath?: string;
}

function loadConfig(): AppConfig {
  try {
    if (fs.existsSync(configFilePath)) {
      const data = fs.readFileSync(configFilePath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Failed to read app config:', err);
  }
  return {};
}

function saveConfig(config: AppConfig): void {
  try {
    const dir = path.dirname(configFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(configFilePath, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save app config:', err);
  }
}

function getDefaultDbPath(): string {
  return path.join(app.getPath('userData'), 'KhataData', 'khata.db');
}

async function initializeDatabase(): Promise<void> {
  const config = loadConfig();
  const dbPath = config.dbPath || getDefaultDbPath();

  try {
    await dbConn.initialize(dbPath);
    if (!config.dbPath) {
      saveConfig({ dbPath });
    }
  } catch (err: any) {
    console.error('Failed to initialize database:', err);
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: 'Khata - Customer Ledger Application',
    show: false,
    backgroundColor: '#0B0F17',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

async function createSafetyBackupBeforeDestructiveOp(operationName: string): Promise<{ success: boolean; error?: string }> {
  try {
    logger.info(`Creating safety backup before destructive operation: ${operationName}`);
    const settings = settingsService.getSettings();
    let backupsDir = settings.backupLocation;

    if (!backupsDir || !fs.existsSync(backupsDir)) {
      backupsDir = path.join(app.getPath('userData'), 'KhataData', 'backups');
    }

    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safetyFilename = `safety-backup-${operationName}-${timestamp}.db`;
    const safetyPath = path.join(backupsDir, safetyFilename);

    const backupRes = await backupService.createBackup(safetyPath);
    if (!backupRes.success) {
      logger.error(`Safety backup creation failed for ${operationName}: ${backupRes.error}`);
      return { success: false, error: backupRes.error || 'Safety backup creation failed' };
    }

    const validateRes = await backupService.validateBackup(safetyPath);
    if (!validateRes.isValid) {
      logger.error(`Safety backup validation failed for ${operationName}: ${validateRes.error}`);
      return { success: false, error: validateRes.error || 'Safety backup validation failed' };
    }

    logger.info(`Safety backup created and validated successfully: ${safetyPath}`);
    return { success: true };
  } catch (err: any) {
    logger.error(`Failed to create safety backup for ${operationName}:`, err);
    return { success: false, error: err.message || 'Safety backup creation failed' };
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('db:get-path', async (): Promise<IPCResponse<string>> => {
    const activePath = dbConn.getDbPath() || loadConfig().dbPath || getDefaultDbPath();
    return { success: true, data: activePath };
  });

  ipcMain.handle('db:select-location', async (): Promise<IPCResponse<string | null>> => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const current = dbConn.getDbPath() || loadConfig().dbPath || getDefaultDbPath();
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Select Khata Database Location',
      defaultPath: current,
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['createDirectory']
    });

    if (result.canceled || !result.filePath) {
      return { success: true, data: null };
    }
    return { success: true, data: result.filePath };
  });

  ipcMain.handle('db:change-location', async (_, newPath: string): Promise<IPCResponse<boolean>> => {
    try {
      if (!newPath) return { success: false, error: 'Invalid database path' };
      const dir = path.dirname(newPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      await dbConn.initialize(newPath);
      saveConfig({ dbPath: newPath });
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Customer IPC APIs
  ipcMain.handle('customer:create', async (_, input): Promise<IPCResponse> => {
    try {
      const customer = khataService.createCustomer(input);
      return { success: true, data: customer };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('customer:get', async (_, id: number): Promise<IPCResponse> => {
    try {
      const customer = khataService.getCustomer(id);
      return { success: true, data: customer };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('customer:get-all', async (_, searchQuery?: string): Promise<IPCResponse> => {
    try {
      const customers = khataService.getCustomers(searchQuery);
      return { success: true, data: customers };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('customer:update', async (_, id: number, input): Promise<IPCResponse> => {
    try {
      const customer = khataService.updateCustomer(id, input);
      return { success: true, data: customer };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('customer:delete', async (_, id: number): Promise<IPCResponse> => {
    try {
      const deleted = khataService.deleteCustomer(id);
      return { success: true, data: deleted };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Khata IPC APIs
  ipcMain.handle('khata:get-by-customer', async (_, customerId: number): Promise<IPCResponse> => {
    try {
      const khata = khataService.getKhataByCustomer(customerId);
      return { success: true, data: khata };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('khata:get-balance', async (_, khataId: number): Promise<IPCResponse> => {
    try {
      const balance = khataService.getKhataBalance(khataId);
      return { success: true, data: balance };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('khata:get-history', async (_, khataId: number, filter?: any): Promise<IPCResponse> => {
    try {
      const history = khataService.getKhataHistory(khataId, filter);
      return { success: true, data: history };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('khata:get-summary', async (_, khataId: number): Promise<IPCResponse> => {
    try {
      const summary = khataService.getKhataSummary(khataId);
      return { success: true, data: summary };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Dashboard IPC API (Phase 2)
  ipcMain.handle('dashboard:get-stats', async (_, todayDateStr?: string): Promise<IPCResponse> => {
    try {
      const stats = khataService.getDashboardStats(todayDateStr);
      return { success: true, data: stats };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Transaction IPC APIs
  ipcMain.handle('transaction:create', async (_, input): Promise<IPCResponse> => {
    try {
      const tx = khataService.createTransaction(input);
      return { success: true, data: tx };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('transaction:get', async (_, id: number): Promise<IPCResponse> => {
    try {
      const tx = khataService.getTransaction(id);
      return { success: true, data: tx };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('transaction:get-all', async (_, khataId: number): Promise<IPCResponse> => {
    try {
      const txs = khataService.getTransactions(khataId);
      return { success: true, data: txs };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('transaction:update', async (_, { id, input }): Promise<IPCResponse> => {
    try {
      const tx = khataService.updateTransaction(id, input);
      return { success: true, data: tx };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Payment IPC APIs
  ipcMain.handle('payment:create', async (_, input): Promise<IPCResponse> => {
    try {
      const payment = khataService.createPayment(input);
      return { success: true, data: payment };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('payment:update', async (_, { id, input }): Promise<IPCResponse> => {
    try {
      const payment = khataService.updatePayment(id, input);
      return { success: true, data: payment };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('payment:get-all', async (_, khataId: number): Promise<IPCResponse> => {
    try {
      const payments = khataService.getPayments(khataId);
      return { success: true, data: payments };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Transaction Deletion (Phase 10)
  ipcMain.handle('transaction:delete', async (_, id: number): Promise<IPCResponse<boolean>> => {
    try {
      const safetyRes = await createSafetyBackupBeforeDestructiveOp('delete-transaction');
      if (!safetyRes.success) {
        return { success: false, error: 'Operation cancelled because a safety backup could not be created.' };
      }

      const deleted = khataService.deleteTransaction(id);
      if (deleted) {
        logger.info(`Successfully deleted transaction #${id}`);
        return { success: true, data: true };
      } else {
        return { success: false, error: 'Transaction not found or could not be deleted.' };
      }
    } catch (err: any) {
      logger.error(`Error deleting transaction #${id}:`, err);
      return { success: false, error: 'Unable to delete the transaction. Your data has not been changed.' };
    }
  });

  // Payment Deletion (Phase 10)
  ipcMain.handle('payment:delete', async (_, id: number): Promise<IPCResponse<boolean>> => {
    try {
      const safetyRes = await createSafetyBackupBeforeDestructiveOp('delete-payment');
      if (!safetyRes.success) {
        return { success: false, error: 'Payment was not deleted because a safety backup could not be created.' };
      }

      const deleted = khataService.deletePayment(id);
      if (deleted) {
        logger.info(`Successfully deleted payment #${id}`);
        return { success: true, data: true };
      } else {
        return { success: false, error: 'Payment not found or could not be deleted.' };
      }
    } catch (err: any) {
      logger.error(`Error deleting payment #${id}:`, err);
      return { success: false, error: 'Unable to delete the payment. Your data has not been changed.' };
    }
  });

  // Printing
  ipcMain.handle('print:receipt', async (_, receiptData): Promise<IPCResponse<boolean>> => {
    try {
      await printingService.printReceipt(receiptData, false);
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('print:export-pdf', async (_, reportData): Promise<IPCResponse<string | null>> => {
    try {
      if (!mainWindow) return { success: false, error: 'No active window' };

      const defaultFilename = `Khata_Summary_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Export PDF Summary Report',
        defaultPath: defaultFilename,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
      });

      if (result.canceled || !result.filePath) {
        return { success: true, data: null };
      }

      const pdfBuffer = await printingService.generateReportPdfBuffer(reportData);
      fs.writeFileSync(result.filePath, pdfBuffer);

      return { success: true, data: result.filePath };
    } catch (err: any) {
      logger.error('Failed to export report PDF:', err);
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('print:export-customer-pdf', async (_, customerReportData): Promise<IPCResponse<string | null>> => {
    try {
      if (!mainWindow) return { success: false, error: 'No active window' };

      const cleanCustomerName = (customerReportData.customerName || 'Customer').replace(/[^a-zA-Z0-9_-]/g, '_');
      const defaultFilename = `Khata_Statement_${cleanCustomerName}_${new Date().toISOString().slice(0, 10)}.pdf`;
      const result = await dialog.showSaveDialog(mainWindow, {
        title: `Export PDF Statement - ${customerReportData.customerName}`,
        defaultPath: defaultFilename,
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
      });

      if (result.canceled || !result.filePath) {
        return { success: true, data: null };
      }

      const pdfBuffer = await printingService.generateCustomerReportPdfBuffer(customerReportData);
      fs.writeFileSync(result.filePath, pdfBuffer);

      return { success: true, data: result.filePath };
    } catch (err: any) {
      logger.error('Failed to export customer report PDF:', err);
      return { success: false, error: err.message };
    }
  });

  // Backup & Restore IPC APIs (Phase 8 & 9)
  ipcMain.handle('backup:select-destination', async (): Promise<IPCResponse<string | null>> => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const settings = settingsService.getSettings();
    let defaultPath = generateBackupFilename();
    if (settings.backupLocation && fs.existsSync(settings.backupLocation)) {
      defaultPath = path.join(settings.backupLocation, defaultPath);
    }
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Select Backup Destination (USB / Folder)',
      defaultPath,
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['createDirectory']
    });

    if (result.canceled || !result.filePath) {
      return { success: true, data: null };
    }
    return { success: true, data: result.filePath };
  });

  ipcMain.handle('backup:select-default-location', async (): Promise<IPCResponse<string | null>> => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Default Backup Folder',
      properties: ['openDirectory', 'createDirectory']
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { success: true, data: null };
    }
    return { success: true, data: result.filePaths[0] };
  });

  ipcMain.handle('backup:select-file', async (): Promise<IPCResponse<string | null>> => {
    if (!mainWindow) return { success: false, error: 'No active window' };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Khata Backup File to Restore',
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['openFile']
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { success: true, data: null };
    }
    return { success: true, data: result.filePaths[0] };
  });

  ipcMain.handle('backup:create', async (_, targetPath: string): Promise<IPCResponse> => {
    try {
      const res = await backupService.createBackup(targetPath);
      if (res.success) {
        return { success: true, data: res.metadata };
      } else {
        return { success: false, error: res.error || 'Backup creation failed' };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('backup:validate', async (_, filePath: string): Promise<IPCResponse> => {
    try {
      const res = await backupService.validateBackup(filePath);
      if (res.isValid) {
        return { success: true, data: res.metadata };
      } else {
        return { success: false, error: res.error || 'Invalid or corrupted Khata backup.' };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('backup:get-last', async (): Promise<IPCResponse> => {
    try {
      const info = backupService.getLastBackupInfo();
      return { success: true, data: info };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('backup:restore', async (_, filePath: string): Promise<IPCResponse> => {
    try {
      const res = await backupService.restoreBackup(filePath);
      if (res.success) {
        return { success: true, data: res.restoredMetadata };
      } else {
        return { success: false, error: res.error || 'Restore failed. Your previous data has been preserved.' };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Settings IPC APIs (Phase 9)
  ipcMain.handle('settings:get', async (): Promise<IPCResponse> => {
    try {
      const settings = settingsService.getSettings();
      return { success: true, data: settings };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('settings:save', async (_, newSettings: Record<string, string>): Promise<IPCResponse> => {
    try {
      const updated = settingsService.saveSettings(newSettings);
      return { success: true, data: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('settings:reset', async (): Promise<IPCResponse> => {
    try {
      const defaults = settingsService.resetSettings();
      return { success: true, data: defaults };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('app:relaunch', async (): Promise<IPCResponse<boolean>> => {
    app.relaunch();
    app.exit(0);
    return { success: true, data: true };
  });

  // Authentication IPC Handlers (Phase 11.5)
  ipcMain.handle('auth:login', async (_, { email, password }): Promise<IPCResponse<boolean>> => {
    try {
      const res = authService.login(email, password);
      if (res.success) {
        return { success: true, data: true };
      } else {
        return { success: false, error: res.error || 'Invalid email or password.' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Authentication error.' };
    }
  });

  ipcMain.handle('auth:logout', async (): Promise<IPCResponse<boolean>> => {
    try {
      const res = authService.logout();
      return { success: true, data: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('auth:check-session', async (): Promise<IPCResponse<boolean>> => {
    return { success: true, data: authService.isAuthenticated() };
  });

  // Branding Logo Upload & Reset IPC Handlers (Phase 11.5)
  ipcMain.handle('branding:select-logo', async (): Promise<IPCResponse<string | null>> => {
    if (!mainWindow) return { success: false, error: 'No active window' };

    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Shop Logo Image',
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
      properties: ['openFile']
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { success: true, data: null };
    }

    const selectedFile = result.filePaths[0];

    try {
      const stat = fs.statSync(selectedFile);
      if (stat.size > 5 * 1024 * 1024) {
        return { success: false, error: 'Image file is too large. Maximum allowed size is 5 MB.' };
      }

      const brandingDir = path.join(app.getPath('userData'), 'KhataData', 'branding');
      if (!fs.existsSync(brandingDir)) {
        fs.mkdirSync(brandingDir, { recursive: true });
      }

      const ext = path.extname(selectedFile).toLowerCase() || '.png';
      const targetFilename = `logo-${Date.now()}${ext}`;
      const targetPath = path.join(brandingDir, targetFilename);

      fs.copyFileSync(selectedFile, targetPath);

      // Read as base64 data URI so Electron renderer can load it cleanly regardless of local file protocol security restrictions
      const fileBuffer = fs.readFileSync(targetPath);
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      const dataUri = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;

      // Save setting
      settingsService.saveSettings({ shopLogo: dataUri });

      logger.info(`Successfully uploaded and saved new shop logo to ${targetPath}`);
      return { success: true, data: dataUri };
    } catch (err: any) {
      logger.error('Failed to save uploaded shop logo:', err);
      return { success: false, error: `Failed to save logo file: ${err.message}` };
    }
  });

  ipcMain.handle('branding:reset-logo', async (): Promise<IPCResponse<Record<string, string>>> => {
    try {
      const updated = settingsService.saveSettings({ shopLogo: '' });
      logger.info('Reset shop logo to developer default');
      return { success: true, data: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });
}

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.khata.app');
  }
  await initializeDatabase();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
