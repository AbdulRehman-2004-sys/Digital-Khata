import { Database } from 'sql.js';

export function runMigrations(db: Database): void {
  // 1. Customers Table
  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);`);

  // 2. Khatas Table (1 Customer -> 1 Khata, UNIQUE customer_id)
  db.run(`
    CREATE TABLE IF NOT EXISTS khatas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_khatas_customer ON khatas(customer_id);`);

  // Ensure all existing customers have a Khata created for them
  const customersWithoutKhata = db.exec(`
    SELECT c.id FROM customers c
    LEFT JOIN khatas k ON k.customer_id = c.id
    WHERE k.id IS NULL;
  `);

  if (customersWithoutKhata.length > 0) {
    for (const row of customersWithoutKhata[0].values) {
      const cId = row[0] as number;
      db.run(`INSERT INTO khatas (customer_id) VALUES (?);`, [cId]);
    }
  }

  // 3. Transactions Table
  // Check if transactions table exists with old customer_id schema
  const txTableInfo = db.exec(`PRAGMA table_info(transactions);`);
  if (txTableInfo.length > 0) {
    const columns = txTableInfo[0].values.map((col: any) => col[1] as string);
    if (!columns.includes('khata_id')) {
      try {
        db.run(`ALTER TABLE transactions ADD COLUMN khata_id INTEGER;`);
      } catch (_) {}
      // Populate khata_id from khatas using customer_id if present
      if (columns.includes('customer_id')) {
        db.run(`
          UPDATE transactions
          SET khata_id = (SELECT id FROM khatas WHERE khatas.customer_id = transactions.customer_id)
          WHERE khata_id IS NULL;
        `);
      }
    }
    if (!columns.includes('created_at')) {
      try {
        db.run(`ALTER TABLE transactions ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP;`);
      } catch (_) {}
    }
    if (!columns.includes('updated_at')) {
      try {
        db.run(`ALTER TABLE transactions ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP;`);
      } catch (_) {}
    }
  } else {
    db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        khata_id INTEGER NOT NULL,
        date DATETIME NOT NULL,
        subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (khata_id) REFERENCES khatas(id) ON DELETE CASCADE
      );
    `);
  }

  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_khata ON transactions(khata_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_khata_date ON transactions(khata_id, date);`);

  // 4. Transaction Items Table
  db.run(`
    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
      total INTEGER NOT NULL CHECK (total >= 0),
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_items_transaction ON transaction_items(transaction_id);`);

  // 5. Payments Table
  const payTableInfo = db.exec(`PRAGMA table_info(payments);`);
  if (payTableInfo.length > 0) {
    const columns = payTableInfo[0].values.map((col: any) => col[1] as string);
    if (!columns.includes('khata_id')) {
      try {
        db.run(`ALTER TABLE payments ADD COLUMN khata_id INTEGER;`);
      } catch (_) {}
      if (columns.includes('customer_id')) {
        db.run(`
          UPDATE payments
          SET khata_id = (SELECT id FROM khatas WHERE khatas.customer_id = payments.customer_id)
          WHERE khata_id IS NULL;
        `);
      }
    }
    if (!columns.includes('created_at')) {
      try {
        db.run(`ALTER TABLE payments ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP;`);
      } catch (_) {}
    }
  } else {
    db.run(`
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        khata_id INTEGER NOT NULL,
        amount INTEGER NOT NULL CHECK (amount > 0),
        date DATETIME NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (khata_id) REFERENCES khatas(id) ON DELETE CASCADE
      );
    `);
  }

  db.run(`CREATE INDEX IF NOT EXISTS idx_payments_khata ON payments(khata_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_payments_khata_date ON payments(khata_id, date);`);

  // 6. Settings Table
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}
