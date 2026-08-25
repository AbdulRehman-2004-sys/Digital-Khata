import path from 'path';
import fs from 'fs';
import { DatabaseConnection } from '../connection';

export interface AppSettings {
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopLogo: string;
  currencyCode: string;
  currencySymbol: string;
  printerType: string;
  printerName: string;
  paperSize: string;
  backupLocation: string;
  databaseLocation: string;
  [key: string]: string;
}

export class SettingsService {
  constructor(private dbConn: DatabaseConnection) {}

  public getDefaultBackupLocation(): string {
    const currentDbPath = this.dbConn.getDbPath();
    if (currentDbPath) {
      return path.join(path.dirname(currentDbPath), 'Backups');
    }
    return '';
  }

  public getSettings(): AppSettings {
    const defaultBackupDir = this.getDefaultBackupLocation();
    const defaults: AppSettings = {
      shopName: 'Taimoor Akram & Brother',
      shopAddress: '',
      shopPhone: '',
      shopLogo: '',
      currencyCode: 'PKR',
      currencySymbol: 'Rs.',
      printerType: 'None',
      printerName: '',
      paperSize: '80mm',
      backupLocation: defaultBackupDir,
      databaseLocation: this.dbConn.getDbPath()
    };

    if (!this.dbConn.isConnected()) {
      return defaults;
    }

    try {
      const db = this.dbConn.getDb();
      const res = db.exec('SELECT key, value FROM settings;');

      const result: AppSettings = { ...defaults };

      if (res.length > 0 && res[0].values) {
        for (const row of res[0].values) {
          const k = row[0] as string;
          const v = row[1] as string;
          if (k) {
            result[k] = v;
          }
        }
      }

      // Always ensure dynamic path attributes reflect actual state
      result.databaseLocation = this.dbConn.getDbPath();
      if (!result.backupLocation) {
        result.backupLocation = defaultBackupDir;
      }
      if (!result.shopName || result.shopName.trim() === '') {
        result.shopName = 'Taimoor Akram & Brother';
      }

      return result;
    } catch (err) {
      console.error('Failed to read settings from database:', err);
      return defaults;
    }
  }

  public saveSettings(newSettings: Record<string, string>): AppSettings {
    if (!this.dbConn.isConnected()) {
      throw new Error('Database is not connected.');
    }

    // Validate shop name if provided
    if ('shopName' in newSettings) {
      const name = (newSettings.shopName || '').trim();
      if (!name) {
        throw new Error('Shop Name is required.');
      }
      newSettings.shopName = name;
    }

    if ('shopAddress' in newSettings) {
      newSettings.shopAddress = (newSettings.shopAddress || '').trim();
    }

    if ('shopPhone' in newSettings) {
      newSettings.shopPhone = (newSettings.shopPhone || '').trim();
    }

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      for (const [key, value] of Object.entries(newSettings)) {
        if (key === 'databaseLocation') continue; // databaseLocation is managed separately via dbConn
        db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [key, String(value ?? '')]);
      }

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      return this.getSettings();
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      console.error('Failed to save settings:', err);
      throw err;
    }
  }

  public resetSettings(): AppSettings {
    if (!this.dbConn.isConnected()) {
      throw new Error('Database is not connected.');
    }

    const defaultBackupDir = this.getDefaultBackupLocation();
    const defaultsToReset: Record<string, string> = {
      shopName: '',
      shopAddress: '',
      shopPhone: '',
      currencyCode: 'PKR',
      currencySymbol: 'Rs.',
      printerType: 'None',
      printerName: '',
      paperSize: '80mm',
      backupLocation: defaultBackupDir
    };

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      for (const [key, value] of Object.entries(defaultsToReset)) {
        db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);', [key, value]);
      }
      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      return this.getSettings();
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      console.error('Failed to reset settings:', err);
      throw err;
    }
  }
}
