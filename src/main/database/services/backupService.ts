import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';
import { DatabaseConnection } from '../connection';
import { paisaToRupees } from '../calculations';
import { BackupMetadata, BackupValidationResult, RestoreResult, LastBackupInfo } from '../../../types';

export function formatLocalDateTime(date: Date = new Date()): string {
  const day = date.getDate().toString().padStart(2, '0');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[date.getMonth()];
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const strHours = hours.toString().padStart(2, '0');
  return `${day} ${month} ${year}, ${strHours}:${minutes} ${ampm}`;
}

export function generateBackupFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const dd = date.getDate().toString().padStart(2, '0');
  const hh = date.getHours().toString().padStart(2, '0');
  const min = date.getMinutes().toString().padStart(2, '0');
  const ss = date.getSeconds().toString().padStart(2, '0');
  return `khata-backup-${yyyy}-${mm}-${dd}-${hh}-${min}-${ss}.db`;
}

export function generatePreRestoreFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const dd = date.getDate().toString().padStart(2, '0');
  const hh = date.getHours().toString().padStart(2, '0');
  const min = date.getMinutes().toString().padStart(2, '0');
  const ss = date.getSeconds().toString().padStart(2, '0');
  return `pre-restore-backup-${yyyy}-${mm}-${dd}-${hh}-${min}-${ss}.db`;
}

export class BackupService {
  constructor(private dbConn: DatabaseConnection) {}

  private async getSqlInstance(): Promise<any> {
    if (this.dbConn.isConnected() && this.dbConn.getSql()) {
      return this.dbConn.getSql();
    }
    const initFn = typeof initSqlJs === 'function' ? initSqlJs : (initSqlJs as any)?.default || initSqlJs;
    return await initFn({
      locateFile: (file: string) => {
        const wasmLocal = path.join(__dirname, '..', file);
        if (fs.existsSync(wasmLocal)) return wasmLocal;
        return path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file);
      }
    });
  }

  public async createBackup(targetPath: string): Promise<{ success: boolean; error?: string; metadata?: BackupMetadata }> {
    try {
      if (!this.dbConn.isConnected()) {
        return { success: false, error: 'Database is not connected.' };
      }

      // Ensure parent directory exists
      const targetDir = path.dirname(targetPath);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const backupTimeStr = formatLocalDateTime();

      // Update active DB settings with backup metadata
      const activeDb = this.dbConn.getDb();
      activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_backup_at', ?);`, [backupTimeStr]);
      activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_backup_path', ?);`, [targetPath]);
      activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_backup_status', 'SUCCESS');`, []);
      activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('app_version', '1.0');`, []);
      activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('schema_version', '1.0');`, []);

      // Persist active DB to disk first
      this.dbConn.saveToDisk();

      // Export binary Uint8Array consistent snapshot
      const dbData = activeDb.export();
      const buffer = Buffer.from(dbData);

      // Write to target backup file atomically
      const tempTargetPath = `${targetPath}.tmp`;
      fs.writeFileSync(tempTargetPath, buffer);
      fs.renameSync(tempTargetPath, targetPath);

      // Validate the created backup file
      const valResult = await this.validateBackup(targetPath);
      if (!valResult.isValid) {
        // Mark last status as failed
        activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_backup_status', 'FAILED');`, []);
        this.dbConn.saveToDisk();
        return { success: false, error: 'Backup could not be verified.' };
      }

      return {
        success: true,
        metadata: valResult.metadata
      };
    } catch (err: any) {
      console.error('Failed to create backup:', err);
      try {
        if (this.dbConn.isConnected()) {
          const activeDb = this.dbConn.getDb();
          activeDb.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('last_backup_status', 'FAILED');`, []);
          this.dbConn.saveToDisk();
        }
      } catch (_) {}
      return { success: false, error: err.message || 'Backup failed.' };
    }
  }

  public async validateBackup(filePath: string): Promise<BackupValidationResult> {
    let tempDb: any = null;
    try {
      if (!fs.existsSync(filePath)) {
        return { isValid: false, error: 'Backup file does not exist.' };
      }

      const stat = fs.statSync(filePath);
      if (stat.size === 0) {
        return { isValid: false, error: 'Backup file is empty (0 bytes).' };
      }

      const buffer = fs.readFileSync(filePath);
      const SQL = await this.getSqlInstance();

      try {
        tempDb = new SQL.Database(buffer);
      } catch (e) {
        return { isValid: false, error: 'File is not a valid SQLite database.' };
      }

      if (!tempDb) {
        return { isValid: false, error: 'Failed to open SQLite database.' };
      }

      // 1. SQLite Integrity Check
      const integrityRes = tempDb.exec('PRAGMA integrity_check;');
      if (
        !integrityRes ||
        integrityRes.length === 0 ||
        !integrityRes[0].values ||
        integrityRes[0].values.length === 0 ||
        integrityRes[0].values[0][0] !== 'ok'
      ) {
        tempDb.close();
        return { isValid: false, error: 'SQLite integrity check failed.' };
      }

      // 2. Check required tables exist
      const tablesRes = tempDb.exec("SELECT name FROM sqlite_master WHERE type='table';");
      const existingTables: string[] = tablesRes.length > 0 ? tablesRes[0].values.map((r: any) => r[0] as string) : [];
      const requiredTables = ['customers', 'khatas', 'transactions', 'transaction_items', 'payments'];
      for (const reqTable of requiredTables) {
        if (!existingTables.includes(reqTable)) {
          tempDb.close();
          return { isValid: false, error: `Required table "${reqTable}" is missing.` };
        }
      }

      // 3. Verify columns in essential tables
      const custInfo = tempDb.exec('PRAGMA table_info(customers);');
      const custCols = custInfo.length > 0 ? custInfo[0].values.map((c: any) => c[1] as string) : [];
      if (!custCols.includes('name') || !custCols.includes('phone')) {
        tempDb.close();
        return { isValid: false, error: 'Customers table schema mismatch.' };
      }

      const txInfo = tempDb.exec('PRAGMA table_info(transactions);');
      const txCols = txInfo.length > 0 ? txInfo[0].values.map((c: any) => c[1] as string) : [];
      if (!txCols.includes('subtotal')) {
        tempDb.close();
        return { isValid: false, error: 'Transactions table schema mismatch.' };
      }

      // 4. Calculate metadata summary
      const custCountRes = tempDb.exec('SELECT COUNT(*) FROM customers;');
      const totalCustomers = custCountRes.length > 0 ? Number(custCountRes[0].values[0][0]) : 0;

      const txCountRes = tempDb.exec('SELECT COUNT(*) FROM transactions;');
      const totalTransactions = txCountRes.length > 0 ? Number(txCountRes[0].values[0][0]) : 0;

      const payCountRes = tempDb.exec('SELECT COUNT(*) FROM payments;');
      const totalPayments = payCountRes.length > 0 ? Number(payCountRes[0].values[0][0]) : 0;

      const txSubtotalRes = tempDb.exec('SELECT COALESCE(SUM(subtotal), 0) FROM transactions;');
      const totalTxPaisa = txSubtotalRes.length > 0 ? Number(txSubtotalRes[0].values[0][0]) : 0;

      const payAmountRes = tempDb.exec('SELECT COALESCE(SUM(amount), 0) FROM payments;');
      const totalPayPaisa = payAmountRes.length > 0 ? Number(payAmountRes[0].values[0][0]) : 0;

      const outstandingPaisa = totalTxPaisa - totalPayPaisa;
      const totalOutstanding = paisaToRupees(outstandingPaisa);

      let createdAt = formatLocalDateTime(stat.mtime);
      if (existingTables.includes('settings')) {
        const lastAtRes = tempDb.exec("SELECT value FROM settings WHERE key = 'last_backup_at';");
        if (lastAtRes.length > 0 && lastAtRes[0].values.length > 0) {
          createdAt = String(lastAtRes[0].values[0][0]);
        }
      }

      tempDb.close();

      const metadata: BackupMetadata = {
        createdAt,
        appVersion: '1.0',
        schemaVersion: '1.0',
        totalCustomers,
        totalOutstanding,
        totalTransactions,
        totalPayments,
        filePath,
        fileSizeBytes: stat.size
      };

      return {
        isValid: true,
        metadata
      };
    } catch (err: any) {
      if (tempDb) {
        try { tempDb.close(); } catch (_) {}
      }
      return { isValid: false, error: err.message || 'Backup validation failed.' };
    }
  }

  public async restoreBackup(backupFilePath: string): Promise<RestoreResult> {
    let safetyBackupPath = '';
    const currentDbPath = this.dbConn.getDbPath();

    try {
      // Step 1: Validate selected backup first
      const valResult = await this.validateBackup(backupFilePath);
      if (!valResult.isValid || !valResult.metadata) {
        return {
          success: false,
          error: valResult.error || 'Invalid or corrupted Khata backup.'
        };
      }

      // Step 2: Create pre-restore safety backup of current database
      const backupsDir = path.join(path.dirname(currentDbPath), 'backups');
      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
      }

      safetyBackupPath = path.join(backupsDir, generatePreRestoreFilename());

      if (this.dbConn.isConnected()) {
        this.dbConn.saveToDisk();
        const activeData = this.dbConn.getDb().export();
        fs.writeFileSync(safetyBackupPath, Buffer.from(activeData));
      } else if (fs.existsSync(currentDbPath)) {
        fs.copyFileSync(currentDbPath, safetyBackupPath);
      } else {
        return { success: false, error: 'Current database file not found for safety backup.' };
      }

      // Validate safety backup
      const safetyVal = await this.validateBackup(safetyBackupPath);
      if (!safetyVal.isValid) {
        return { success: false, error: 'Failed to create a valid safety backup of current database.' };
      }

      // Step 3: Close active DB connections
      this.dbConn.close();

      // Step 4: Replace active database file with backup
      fs.copyFileSync(backupFilePath, currentDbPath);

      // Step 5: Re-initialize database
      await this.dbConn.initialize(currentDbPath);

      // Step 6: Verify restored database
      const restoredVal = await this.validateBackup(currentDbPath);
      if (!restoredVal.isValid) {
        // Revert to safety backup
        this.dbConn.close();
        if (fs.existsSync(safetyBackupPath)) {
          fs.copyFileSync(safetyBackupPath, currentDbPath);
        }
        await this.dbConn.initialize(currentDbPath);
        return {
          success: false,
          error: 'Restore failed. Your previous data has been preserved.'
        };
      }

      return {
        success: true,
        restoredMetadata: valResult.metadata
      };
    } catch (err: any) {
      console.error('Error during database restore:', err);

      // Try emergency recovery from safety backup
      try {
        if (safetyBackupPath && fs.existsSync(safetyBackupPath)) {
          this.dbConn.close();
          fs.copyFileSync(safetyBackupPath, currentDbPath);
          await this.dbConn.initialize(currentDbPath);
        }
      } catch (recErr) {
        console.error('Failed emergency recovery from safety backup:', recErr);
      }

      return {
        success: false,
        error: 'Restore failed. Your previous data has been preserved.'
      };
    }
  }

  public getLastBackupInfo(): LastBackupInfo {
    if (!this.dbConn.isConnected()) {
      return { date: null, location: null, status: null };
    }

    try {
      const db = this.dbConn.getDb();
      const res = db.exec("SELECT key, value FROM settings WHERE key IN ('last_backup_at', 'last_backup_path', 'last_backup_status');");

      let date: string | null = null;
      let location: string | null = null;
      let status: string | null = null;

      if (res.length > 0 && res[0].values) {
        for (const row of res[0].values) {
          const k = row[0] as string;
          const v = row[1] as string;
          if (k === 'last_backup_at') date = v;
          if (k === 'last_backup_path') location = v;
          if (k === 'last_backup_status') status = v;
        }
      }

      return { date, location, status };
    } catch (e) {
      return { date: null, location: null, status: null };
    }
  }
}
