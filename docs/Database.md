# Database Specification - Khata Application (Phase 1)

## Architecture
- **Engine**: SQLite 3 (compiled to WASM via `sql.js`, executed offline inside Electron Main process)
- **Process Isolation**: React Renderer -> ContextBridge Preload -> IPC Channels -> Database Service / Repositories -> SQLite.
- **Constraints & Foreign Keys**: Enabled (`PRAGMA foreign_keys = ON;`).
- **File Persistence**: Atomically written to disk using temporary snapshot writes (`khata.db.tmp` -> `khata.db`).

---

## Data Representations

### 1. Money Representation
- **Rule**: NO floating-point arithmetic for money calculations to eliminate rounding errors (e.g. `0.1 + 0.2`).
- **Internal Storage**: Integer Paisa (1 PKR = 100 Paisa).
- **Example**: Rs. 500 is stored as `50000` Paisa. Rs. 500.50 is stored as `50050` Paisa.
- **Conversion**:
  - `rupeesToPaisa(rupees)` = `Math.round(rupees * 100)`
  - `paisaToRupees(paisa)` = `Number((paisa / 100).toFixed(2))`

### 2. Quantity / Weight Representation
- **Rule**: Items may be sold by count or weight (e.g. `10` units, `5.5` kg, `2.25` kg).
- **Internal Storage**: `REAL` floating-point number with SQLite `CHECK (quantity > 0)`.
- **Item Total Rule**: `totalPaisa = Math.round(quantity * unitPricePaisa)`.

---

## Schema & Tables

### 1. `customers`
Stores customer profile records.
```sql
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
```

### 2. `khatas`
Customer ledger header (One Customer -> One Khata).
```sql
CREATE TABLE IF NOT EXISTS khatas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_khatas_customer ON khatas(customer_id);
```

### 3. `transactions`
Sales transaction records belonging to a Khata. `subtotal` is stored as Integer Paisa.
```sql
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

CREATE INDEX IF NOT EXISTS idx_transactions_khata ON transactions(khata_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
```

### 4. `transaction_items`
Line items belonging to a transaction.
```sql
CREATE TABLE IF NOT EXISTS transaction_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    quantity REAL NOT NULL CHECK (quantity > 0),
    unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
    total INTEGER NOT NULL CHECK (total >= 0),
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_items_transaction ON transaction_items(transaction_id);
```

### 5. `payments`
Cash payments made by a customer toward their Khata balance. `amount` is stored as Integer Paisa (`> 0`).
```sql
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    khata_id INTEGER NOT NULL,
    amount INTEGER NOT NULL CHECK (amount > 0),
    date DATETIME NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (khata_id) REFERENCES khatas(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_khata ON payments(khata_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(date);
```

### 6. `settings`
System metadata and shop configuration.
```sql
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
```

---

## Calculation Query
Outstanding balance is computed dynamically via SQL:
```sql
SELECT 
    c.id,
    c.name,
    c.phone,
    k.id AS khata_id,
    COALESCE((SELECT SUM(subtotal) FROM transactions WHERE khata_id = k.id), 0) AS total_transactions_paisa,
    COALESCE((SELECT SUM(amount) FROM payments WHERE khata_id = k.id), 0) AS total_payments_paisa,
    (
        COALESCE((SELECT SUM(subtotal) FROM transactions WHERE khata_id = k.id), 0) -
        COALESCE((SELECT SUM(amount) FROM payments WHERE khata_id = k.id), 0)
    ) AS outstanding_balance_paisa
FROM customers c
JOIN khatas k ON k.customer_id = c.id;
```
