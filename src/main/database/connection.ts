import initSqlJs, { Database } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { runMigrations } from './migrations';

export class DatabaseConnection {
  private db: Database | null = null;
  private currentDbPath: string = '';
  private SQL: any = null;

  public getDbPath(): string {
    return this.currentDbPath;
  }

  public getDb(): Database {
    if (!this.db) {
      throw new Error('Database is not initialized.');
    }
    return this.db;
  }

  public isConnected(): boolean {
    return this.db !== null;
  }

  public getSql(): any {
    return this.SQL;
  }

  public async initialize(dbPath: string): Promise<void> {
    try {
      if (!this.SQL) {
        const initFn = typeof initSqlJs === 'function' ? initSqlJs : (initSqlJs as any)?.default || initSqlJs;
        this.SQL = await initFn({
          locateFile: (file: string) => {
            const wasmLocal = path.join(__dirname, file);
            if (fs.existsSync(wasmLocal)) return wasmLocal;

            if (process.resourcesPath) {
              const wasmResources = path.join(process.resourcesPath, file);
              if (fs.existsSync(wasmResources)) return wasmResources;
            }

            const wasmNodeModules = path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file);
            if (fs.existsSync(wasmNodeModules)) return wasmNodeModules;

            return file;
          }
        });
      }

      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      let buffer: Buffer | undefined;
      if (fs.existsSync(dbPath)) {
        buffer = fs.readFileSync(dbPath);
      }

      this.db = new this.SQL.Database(buffer);
      this.currentDbPath = dbPath;

      if (!this.db) {
        throw new Error('Database instance is null after initialization');
      }

      // Enable foreign key constraints in SQLite
      this.db.run('PRAGMA foreign_keys = ON;');

      // Run schema migrations
      runMigrations(this.db);

      // Perform Phase 10 Database Integrity & Structure Check
      if (!this.checkIntegrity() || !this.validateStructure()) {
        throw new Error('The database may be corrupted. Please create/use a backup or contact support.');
      }

      // Persist initial database file to disk if new
      this.saveToDisk();
    } catch (error: any) {
      console.error(`Failed to initialize database at "${dbPath}":`, error);
      throw error;
    }
  }

  public checkIntegrity(): boolean {
    if (!this.db) return false;
    try {
      const res = this.db.exec('PRAGMA integrity_check;');
      if (res.length > 0 && res[0].values && res[0].values.length > 0) {
        const val = res[0].values[0][0];
        return String(val).toLowerCase() === 'ok';
      }
      return false;
    } catch (e) {
      console.error('Database integrity check failed:', e);
      return false;
    }
  }

  public validateStructure(): boolean {
    if (!this.db) return false;
    try {
      const tables = ['customers', 'khatas', 'transactions', 'transaction_items', 'payments', 'settings'];
      const res = this.db.exec("SELECT name FROM sqlite_master WHERE type='table';");
      if (res.length === 0 || !res[0].values) return false;
      const foundTables = new Set(res[0].values.map((row: any) => String(row[0])));
      for (const table of tables) {
        if (!foundTables.has(table)) {
          return false;
        }
      }
      return true;
    } catch (e) {
      console.error('Database structure validation failed:', e);
      return false;
    }
  }

  public saveToDisk(): void {
    if (!this.db || !this.currentDbPath) return;
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      const tempPath = `${this.currentDbPath}.tmp`;
      fs.writeFileSync(tempPath, buffer);
      fs.renameSync(tempPath, this.currentDbPath);
    } catch (error) {
      console.error('Failed to save database to disk:', error);
      throw error;
    }
  }

  public close(): void {
    if (this.db) {
      this.saveToDisk();
      this.db.close();
      this.db = null;
    }
  }
}
