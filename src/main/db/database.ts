import initSqlJs, { Database } from 'sql.js';
import path from 'path';
import fs from 'fs';
import {
  Customer,
  Transaction,
  TransactionItem,
  Payment,
  DashboardStats,
  ShopSettings,
  CreateCustomerInput,
  CreateTransactionInput,
  CreatePaymentInput
} from '../../types';

export class KhataDatabase {
  private db: Database | null = null;
  private currentDbPath: string = '';
  private SQL: any = null;

  public getDbPath(): string {
    return this.currentDbPath;
  }

  public isConnected(): boolean {
    return this.db !== null;
  }

  public async initDatabase(dbPath: string): Promise<void> {
    try {
      if (!this.SQL) {
        const initFn = typeof initSqlJs === 'function' ? initSqlJs : (initSqlJs as any)?.default || initSqlJs;
        this.SQL = await initFn({
          locateFile: (file: string) => {
            const wasmLocal = path.join(__dirname, file);
            if (fs.existsSync(wasmLocal)) return wasmLocal;
            return path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file);
          }
        });
      }

      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (this.db) {
        this.saveToDisk();
        this.db.close();
        this.db = null;
      }

      this.currentDbPath = dbPath;

      if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath);
        this.db = new this.SQL.Database(fileBuffer);
      } else {
        this.db = new this.SQL.Database();
        this.saveToDisk();
      }

      if (!this.db) {
        throw new Error('Database instance is null after initialization');
      }

      this.db.run('PRAGMA foreign_keys = ON;');
      this.runMigrations();
    } catch (error: any) {
      this.db = null;
      throw new Error(`Failed to initialize database at "${dbPath}": ${error.message}`);
    }
  }

  private saveToDisk(): void {
    if (!this.db || !this.currentDbPath) return;
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.currentDbPath, buffer);
  }

  private runMigrations(): void {
    if (!this.db) throw new Error('Database connection is not active.');

    this.db.run(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
      CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        date DATETIME NOT NULL,
        subtotal REAL NOT NULL CHECK (subtotal >= 0),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_transactions_customer ON transactions(customer_id);
      CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);

      CREATE TABLE IF NOT EXISTS transaction_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_id INTEGER NOT NULL,
        item_name TEXT NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        unit_price REAL NOT NULL CHECK (unit_price >= 0),
        total REAL NOT NULL CHECK (total >= 0),
        FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_items_transaction ON transaction_items(transaction_id);

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        transaction_id INTEGER,
        amount REAL NOT NULL CHECK (amount > 0),
        date DATETIME NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
      CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(date);

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    // Default settings
    const defaultSettings: Record<string, string> = {
      shopName: 'My Local Shop',
      shopPhone: '',
      shopAddress: '',
      autoBackupOnExit: 'false'
    };

    for (const [key, value] of Object.entries(defaultSettings)) {
      this.db.run(
        'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
        [key, value]
      );
    }

    this.saveToDisk();
  }

  // ================= CUSTOMERS =================

  public getCustomers(searchQuery: string = ''): Customer[] {
    if (!this.db) throw new Error('Database connection is not active.');

    let sql = `
      SELECT 
        c.id,
        c.name,
        c.phone,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        COALESCE((SELECT SUM(subtotal) FROM transactions WHERE customer_id = c.id), 0) AS totalCredit,
        COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0) AS totalPaid,
        (
          COALESCE((SELECT SUM(subtotal) FROM transactions WHERE customer_id = c.id), 0) -
          COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0)
        ) AS outstandingBalance
      FROM customers c
    `;

    const trimmed = searchQuery.trim();
    let params: any[] = [];
    if (trimmed) {
      sql += ` WHERE c.name LIKE ? OR c.phone LIKE ?`;
      params = [`%${trimmed}%`, `%${trimmed}%`];
    }
    sql += ` ORDER BY c.name ASC`;

    const stmt = this.db.prepare(sql);
    if (trimmed) {
      stmt.bind(params);
    }

    const customers: Customer[] = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      customers.push({
        id: Number(row.id),
        name: String(row.name),
        phone: String(row.phone),
        createdAt: String(row.createdAt),
        updatedAt: String(row.updatedAt),
        totalCredit: Number(row.totalCredit),
        totalPaid: Number(row.totalPaid),
        outstandingBalance: Number(row.outstandingBalance)
      });
    }
    stmt.free();

    return customers;
  }

  public getCustomerById(id: number): Customer | null {
    if (!this.db) throw new Error('Database connection is not active.');

    const sql = `
      SELECT 
        c.id,
        c.name,
        c.phone,
        c.created_at AS createdAt,
        c.updated_at AS updatedAt,
        COALESCE((SELECT SUM(subtotal) FROM transactions WHERE customer_id = c.id), 0) AS totalCredit,
        COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0) AS totalPaid,
        (
          COALESCE((SELECT SUM(subtotal) FROM transactions WHERE customer_id = c.id), 0) -
          COALESCE((SELECT SUM(amount) FROM payments WHERE customer_id = c.id), 0)
        ) AS outstandingBalance
      FROM customers c
      WHERE c.id = ?
    `;

    const stmt = this.db.prepare(sql);
    stmt.bind([id]);
    let customer: Customer | null = null;
    if (stmt.step()) {
      const row = stmt.getAsObject();
      customer = {
        id: Number(row.id),
        name: String(row.name),
        phone: String(row.phone),
        createdAt: String(row.createdAt),
        updatedAt: String(row.updatedAt),
        totalCredit: Number(row.totalCredit),
        totalPaid: Number(row.totalPaid),
        outstandingBalance: Number(row.outstandingBalance)
      };
    }
    stmt.free();
    return customer;
  }

  public addCustomer(input: CreateCustomerInput): Customer {
    if (!this.db) throw new Error('Database connection is not active.');

    this.db.run(
      'INSERT INTO customers (name, phone, created_at, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
      [input.name.trim(), input.phone.trim()]
    );

    const res = this.db.exec('SELECT last_insert_rowid() AS id');
    const lastId = res[0].values[0][0] as number;
    this.saveToDisk();

    return this.getCustomerById(lastId)!;
  }

  public updateCustomer(id: number, input: CreateCustomerInput): Customer {
    if (!this.db) throw new Error('Database connection is not active.');

    this.db.run(
      'UPDATE customers SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [input.name.trim(), input.phone.trim(), id]
    );
    this.saveToDisk();

    return this.getCustomerById(id)!;
  }

  public deleteCustomer(id: number): boolean {
    if (!this.db) throw new Error('Database connection is not active.');

    this.db.run('DELETE FROM customers WHERE id = ?', [id]);
    this.saveToDisk();
    return true;
  }

  // ================= TRANSACTIONS & PAYMENTS =================

  public addTransaction(input: CreateTransactionInput): { transactionId: number; paymentId?: number } {
    if (!this.db) throw new Error('Database connection is not active.');
    if (!input.items || input.items.length === 0) {
      throw new Error('Transaction must contain at least one item.');
    }

    let calculatedSubtotal = 0;
    const validatedItems = input.items.map((item) => {
      if (item.quantity <= 0) throw new Error(`Invalid quantity for item "${item.itemName}"`);
      if (item.unitPrice < 0) throw new Error(`Invalid price for item "${item.itemName}"`);
      const total = item.quantity * item.unitPrice;
      calculatedSubtotal += total;
      return {
        itemName: item.itemName.trim(),
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total
      };
    });

    this.db.run('BEGIN TRANSACTION;');
    try {
      // 1. Insert Transaction
      const khataId = (input as any).khataId || input.customerId || 0;
      this.db.run(
        'INSERT INTO transactions (customer_id, date, subtotal, notes, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [khataId, input.date || new Date().toISOString(), calculatedSubtotal, input.notes?.trim() || null]
      );

      const res = this.db.exec('SELECT last_insert_rowid() AS id');
      const transactionId = Number(res[0].values[0][0]);

      // 2. Insert Items
      for (const item of validatedItems) {
        this.db.run(
          'INSERT INTO transaction_items (transaction_id, item_name, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?)',
          [transactionId, item.itemName, item.quantity, item.unitPrice, item.total]
        );
      }

      // 3. Optional Payment
      let paymentId: number | undefined;
      if (input.paymentAmount && input.paymentAmount > 0) {
        const cId = input.customerId || (input as any).khataId || 0;
        this.db.run(
          'INSERT INTO payments (customer_id, transaction_id, amount, date, notes, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
          [cId, transactionId, input.paymentAmount, input.date || new Date().toISOString(), 'Payment against tx #' + transactionId]
        );
        const payRes = this.db.exec('SELECT last_insert_rowid() AS id');
        paymentId = Number(payRes[0].values[0][0]);
      }

      this.db.run('COMMIT;');
      this.saveToDisk();

      return { transactionId, paymentId };
    } catch (e) {
      this.db.run('ROLLBACK;');
      throw e;
    }
  }

  public addPayment(input: CreatePaymentInput): Payment {
    if (!this.db) throw new Error('Database connection is not active.');
    if (input.amount <= 0) {
      throw new Error('Payment amount must be greater than 0.');
    }

    const khataId = (input as any).khataId || input.customerId || 0;
    const txId = (input as any).transactionId || null;
    this.db.run(
      'INSERT INTO payments (customer_id, transaction_id, amount, date, notes, created_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
      [khataId, txId, input.amount, input.date || new Date().toISOString(), input.notes?.trim() || null]
    );

    const res = this.db.exec('SELECT last_insert_rowid() AS id');
    const paymentId = Number(res[0].values[0][0]);
    this.saveToDisk();

    const stmt = this.db.prepare(`
      SELECT id, customer_id AS customerId, transaction_id AS transactionId, amount, date, notes, created_at AS createdAt
      FROM payments WHERE id = ?
    `);
    stmt.bind([paymentId]);
    stmt.step();
    const row = stmt.getAsObject();
    stmt.free();

    return {
      id: Number(row.id),
      customerId: Number(row.customerId),
      transactionId: row.transactionId ? Number(row.transactionId) : null,
      amount: Number(row.amount),
      date: String(row.date),
      notes: row.notes ? String(row.notes) : undefined,
      createdAt: String(row.createdAt)
    };
  }

  public getCustomerKhata(customerId: number): {
    customer: Customer;
    transactions: (Transaction & { items: TransactionItem[]; paymentReceived?: number })[];
    payments: Payment[];
  } {
    if (!this.db) throw new Error('Database connection is not active.');

    const customer = this.getCustomerById(customerId);
    if (!customer) {
      throw new Error(`Customer with ID ${customerId} not found.`);
    }

    const txStmt = this.db.prepare(`
      SELECT 
        t.id,
        t.customer_id AS customerId,
        t.date,
        t.subtotal,
        t.notes,
        t.created_at AS createdAt,
        COALESCE((SELECT SUM(amount) FROM payments WHERE transaction_id = t.id), 0) AS paymentReceived
      FROM transactions t
      WHERE t.customer_id = ?
      ORDER BY t.date DESC, t.id DESC
    `);
    txStmt.bind([customerId]);

    const transactions: (Transaction & { items: TransactionItem[]; paymentReceived?: number })[] = [];
    while (txStmt.step()) {
      const row = txStmt.getAsObject();
      transactions.push({
        id: Number(row.id),
        customerId: Number(row.customerId),
        date: String(row.date),
        subtotal: Number(row.subtotal),
        notes: row.notes ? String(row.notes) : undefined,
        createdAt: String(row.createdAt),
        paymentReceived: Number(row.paymentReceived),
        items: []
      });
    }
    txStmt.free();

    const itemStmt = this.db.prepare(`
      SELECT id, transaction_id AS transactionId, item_name AS itemName, quantity, unit_price AS unitPrice, total
      FROM transaction_items
      WHERE transaction_id = ?
    `);

    for (const tx of transactions) {
      itemStmt.bind([tx.id]);
      const items: TransactionItem[] = [];
      while (itemStmt.step()) {
        const row = itemStmt.getAsObject();
        items.push({
          id: Number(row.id),
          transactionId: Number(row.transactionId),
          itemName: String(row.itemName),
          quantity: Number(row.quantity),
          unitPrice: Number(row.unitPrice),
          total: Number(row.total)
        });
      }
      tx.items = items;
      itemStmt.reset();
    }
    itemStmt.free();

    const payStmt = this.db.prepare(`
      SELECT id, customer_id AS customerId, transaction_id AS transactionId, amount, date, notes, created_at AS createdAt
      FROM payments
      WHERE customer_id = ?
      ORDER BY date DESC, id DESC
    `);
    payStmt.bind([customerId]);
    const payments: Payment[] = [];
    while (payStmt.step()) {
      const row = payStmt.getAsObject();
      payments.push({
        id: Number(row.id),
        customerId: Number(row.customerId),
        transactionId: row.transactionId ? Number(row.transactionId) : null,
        amount: Number(row.amount),
        date: String(row.date),
        notes: row.notes ? String(row.notes) : undefined,
        createdAt: String(row.createdAt)
      });
    }
    payStmt.free();

    return { customer, transactions, payments };
  }

  // ================= DASHBOARD & SETTINGS =================

  public getDashboardStats(): DashboardStats {
    if (!this.db) throw new Error('Database connection is not active.');

    const res = this.db.exec(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS totalCustomers,
        (
          COALESCE((SELECT SUM(subtotal) FROM transactions), 0) -
          COALESCE((SELECT SUM(amount) FROM payments), 0)
        ) AS totalOutstanding,
        (SELECT COALESCE(SUM(subtotal), 0) FROM transactions WHERE DATE(date) = DATE('now', 'localtime')) AS todayTransactionsSubtotal,
        (SELECT COUNT(*) FROM transactions WHERE DATE(date) = DATE('now', 'localtime')) AS todayTransactionsCount,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE DATE(date) = DATE('now', 'localtime')) AS todayPaymentsAmount,
        (SELECT COUNT(*) FROM payments WHERE DATE(date) = DATE('now', 'localtime')) AS todayPaymentsCount
    `);

    if (res.length > 0 && res[0].values.length > 0) {
      const v = res[0].values[0];
      return {
        totalCustomers: Number(v[0]),
        totalOutstanding: Number(v[1]),
        todayTransactionsSubtotal: Number(v[2]),
        todayTransactionsCount: Number(v[3]),
        todayPaymentsAmount: Number(v[4]),
        todayPaymentsCount: Number(v[5])
      };
    }

    return {
      totalCustomers: 0,
      totalOutstanding: 0,
      todayTransactionsSubtotal: 0,
      todayTransactionsCount: 0,
      todayPaymentsAmount: 0,
      todayPaymentsCount: 0
    };
  }

  public getSettings(): Record<string, string> {
    if (!this.db) throw new Error('Database connection is not active.');
    const res = this.db.exec('SELECT key, value FROM settings');
    const result: Record<string, string> = { dbPath: this.currentDbPath };
    if (res.length > 0) {
      for (const val of res[0].values) {
        result[String(val[0])] = String(val[1]);
      }
    }
    return result;
  }

  public updateSetting(key: string, value: string): void {
    if (!this.db) throw new Error('Database connection is not active.');
    this.db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value]
    );
    this.saveToDisk();
  }

  // ================= BACKUP & RESTORE =================

  public backupDatabase(targetFilePath: string): void {
    if (!this.db) throw new Error('Database connection is not active.');

    this.saveToDisk();

    const dir = path.dirname(targetFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.copyFileSync(this.currentDbPath, targetFilePath);
  }

  public async restoreDatabase(backupFilePath: string): Promise<void> {
    if (!fs.existsSync(backupFilePath)) {
      throw new Error(`Backup file does not exist at "${backupFilePath}".`);
    }

    // Verify backup schema
    try {
      const backupBuf = fs.readFileSync(backupFilePath);
      const testDb = new this.SQL.Database(backupBuf);
      const res = testDb.exec("SELECT name FROM sqlite_master WHERE type='table'");
      testDb.close();

      const existingNames = res.length > 0 ? res[0].values.map((v: any) => String(v[0])) : [];
      const required = ['customers', 'transactions', 'transaction_items', 'payments'];
      for (const req of required) {
        if (!existingNames.includes(req)) {
          throw new Error(`Backup is missing table "${req}"`);
        }
      }
    } catch (e: any) {
      throw new Error(`Invalid backup file: ${e.message}`);
    }

    // Create safety backup
    if (this.currentDbPath && fs.existsSync(this.currentDbPath)) {
      const safetyPath = `${this.currentDbPath}.safety_backup_${Date.now()}`;
      fs.copyFileSync(this.currentDbPath, safetyPath);
    }

    if (this.db) {
      this.db.close();
      this.db = null;
    }

    fs.copyFileSync(backupFilePath, this.currentDbPath);
    await this.initDatabase(this.currentDbPath);
  }
}
