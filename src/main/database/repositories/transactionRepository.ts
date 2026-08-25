import { DatabaseConnection } from '../connection';
import { Transaction, TransactionItem, CreateTransactionInput } from '../../../types';
import { rupeesToPaisa, paisaToRupees, calculateItemTotalPaisa, calculateTransactionSubtotalPaisa } from '../calculations';

export class TransactionRepository {
  constructor(private dbConn: DatabaseConnection) {}

  public createTransaction(input: CreateTransactionInput): Transaction {
    let targetKhataId = input.khataId;
    if (!targetKhataId && input.customerId) {
      const db = this.dbConn.getDb();
      const stmt = db.prepare(`SELECT id FROM khatas WHERE customer_id = ?;`);
      stmt.bind([input.customerId]);
      if (stmt.step()) {
        targetKhataId = stmt.getAsObject().id as number;
      }
      stmt.free();
    }

    if (!targetKhataId || targetKhataId <= 0) {
      throw new Error('Valid khataId or customerId is required');
    }
    if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
      throw new Error('Transaction must contain at least one line item');
    }

    // Validate and calculate items server-side (Rule 1 & Rule 2)
    const itemsDataPaisa = input.items.map((item, index) => {
      const name = item.itemName ? item.itemName.trim() : '';
      if (!name) {
        throw new Error(`Line item #${index + 1} must have a name`);
      }
      if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) {
        throw new Error(`Invalid quantity for "${name}": quantity must be greater than 0`);
      }
      if (typeof item.unitPrice !== 'number' || isNaN(item.unitPrice) || item.unitPrice <= 0) {
        throw new Error(`Invalid unit price for "${name}": price must be greater than 0`);
      }

      const unitPricePaisa = rupeesToPaisa(item.unitPrice);
      const totalPaisa = calculateItemTotalPaisa(item.quantity, unitPricePaisa);

      return {
        itemName: name,
        quantity: item.quantity,
        unitPricePaisa,
        totalPaisa
      };
    });

    const subtotalPaisa = calculateTransactionSubtotalPaisa(itemsDataPaisa.map(i => i.totalPaisa));
    const txDate = input.date || new Date().toISOString();
    const notes = input.notes || null;

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      // 1. Insert Transaction Header with dynamic column inspection
      const txInfo = db.exec(`PRAGMA table_info(transactions);`);
      const columns = txInfo.length > 0 ? txInfo[0].values.map((col: any) => col[1] as string) : [];
      const hasCustomerId = columns.includes('customer_id');
      const hasKhataId = columns.includes('khata_id');
      const hasUpdatedAt = columns.includes('updated_at');
      const hasCreatedAt = columns.includes('created_at');

      let targetCustomerId = input.customerId;
      if (!targetCustomerId) {
        const custStmt = db.prepare(`SELECT customer_id FROM khatas WHERE id = ?;`);
        custStmt.bind([targetKhataId]);
        if (custStmt.step()) {
          targetCustomerId = custStmt.getAsObject().customer_id as number;
        }
        custStmt.free();
      }

      const colNames: string[] = [];
      const colVals: any[] = [];

      if (hasKhataId) {
        colNames.push('khata_id');
        colVals.push(targetKhataId);
      }
      if (hasCustomerId) {
        colNames.push('customer_id');
        colVals.push(targetCustomerId);
      }
      colNames.push('date');
      colVals.push(txDate);
      colNames.push('subtotal');
      colVals.push(subtotalPaisa);
      if (notes !== null && notes !== undefined) {
        colNames.push('notes');
        colVals.push(notes);
      }
      if (hasCreatedAt) {
        colNames.push('created_at');
        colVals.push(new Date().toISOString());
      }
      if (hasUpdatedAt) {
        colNames.push('updated_at');
        colVals.push(new Date().toISOString());
      }

      const placeholders = colNames.map(() => '?').join(', ');
      db.run(
        `INSERT INTO transactions (${colNames.join(', ')}) VALUES (${placeholders});`,
        colVals
      );

      const res = db.exec('SELECT last_insert_rowid() as id;');
      const transactionId = res[0].values[0][0] as number;

      // 2. Insert Transaction Items
      for (const item of itemsDataPaisa) {
        db.run(
          `INSERT INTO transaction_items (transaction_id, item_name, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?);`,
          [transactionId, item.itemName, item.quantity, item.unitPricePaisa, item.totalPaisa]
        );
      }

      // 3. Optional initial payment recorded atomically
      if (input.paymentAmount && input.paymentAmount > 0) {
        const paymentPaisa = rupeesToPaisa(input.paymentAmount);

        const payInfo = db.exec(`PRAGMA table_info(payments);`);
        const payCols = payInfo.length > 0 ? payInfo[0].values.map((col: any) => col[1] as string) : [];
        const payHasKhataId = payCols.includes('khata_id');
        const payHasCustomerId = payCols.includes('customer_id');
        const payHasCreatedAt = payCols.includes('created_at');

        const payColNames: string[] = [];
        const payColVals: any[] = [];
        if (payHasKhataId) {
          payColNames.push('khata_id');
          payColVals.push(targetKhataId);
        }
        if (payHasCustomerId) {
          payColNames.push('customer_id');
          payColVals.push(targetCustomerId);
        }
        payColNames.push('amount');
        payColVals.push(paymentPaisa);
        payColNames.push('date');
        payColVals.push(txDate);
        if (notes) {
          payColNames.push('notes');
          payColVals.push(notes);
        }
        if (payHasCreatedAt) {
          payColNames.push('created_at');
          payColVals.push(new Date().toISOString());
        }

        const payPlaceholders = payColNames.map(() => '?').join(', ');
        db.run(
          `INSERT INTO payments (${payColNames.join(', ')}) VALUES (${payPlaceholders});`,
          payColVals
        );
      }

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      const createdTx = this.getTransaction(transactionId);
      if (!createdTx) {
        throw new Error('Failed to retrieve newly created transaction');
      }

      return createdTx;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }

  public getTransaction(id: number): Transaction | null {
    const db = this.dbConn.getDb();
    const stmt = db.prepare(`
      SELECT t.id, t.khata_id, k.customer_id, t.date, t.subtotal, t.notes, t.created_at, t.updated_at
      FROM transactions t
      JOIN khatas k ON k.id = t.khata_id
      WHERE t.id = ?;
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject();
    stmt.free();

    const itemsRes = db.exec(`
      SELECT id, transaction_id, item_name, quantity, unit_price, total
      FROM transaction_items
      WHERE transaction_id = ${id}
      ORDER BY id ASC;
    `);

    const items: TransactionItem[] = itemsRes.length > 0
      ? itemsRes[0].values.map((itemRow: any) => ({
          id: itemRow[0] as number,
          transactionId: itemRow[1] as number,
          itemName: itemRow[2] as string,
          quantity: itemRow[3] as number,
          unitPrice: paisaToRupees(itemRow[4] as number),
          total: paisaToRupees(itemRow[5] as number)
        }))
      : [];

    return {
      id: row.id as number,
      khataId: row.khata_id as number,
      customerId: row.customer_id as number,
      date: row.date as string,
      subtotal: paisaToRupees(row.subtotal as number),
      notes: row.notes as string || undefined,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      items
    };
  }

  public getTransactionsByKhata(khataId: number): Transaction[] {
    const db = this.dbConn.getDb();
    const txRes = db.exec(`
      SELECT id
      FROM transactions
      WHERE khata_id = ${khataId}
      ORDER BY date DESC, id DESC;
    `);

    if (txRes.length === 0) return [];

    return txRes[0].values.map((row: any) => {
      const txId = row[0] as number;
      return this.getTransaction(txId)!;
    }).filter(Boolean);
  }

  public deleteTransaction(id: number): boolean {
    const tx = this.getTransaction(id);
    if (!tx) return false;

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      db.run(`DELETE FROM transaction_items WHERE transaction_id = ?;`, [id]);
      db.run(`DELETE FROM transactions WHERE id = ?;`, [id]);

      db.run('COMMIT;');
      this.dbConn.saveToDisk();
      return true;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }

  public updateTransaction(id: number, input: CreateTransactionInput): Transaction {
    const existingTx = this.getTransaction(id);
    if (!existingTx) {
      throw new Error(`Transaction #${id} not found`);
    }

    if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
      throw new Error('Transaction must contain at least one line item');
    }

    const itemsDataPaisa = input.items.map((item, index) => {
      const name = item.itemName ? item.itemName.trim() : '';
      if (!name) {
        throw new Error(`Line item #${index + 1} must have a name`);
      }
      if (typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity <= 0) {
        throw new Error(`Invalid quantity for "${name}"`);
      }
      if (typeof item.unitPrice !== 'number' || isNaN(item.unitPrice) || item.unitPrice <= 0) {
        throw new Error(`Invalid unit price for "${name}"`);
      }

      const unitPricePaisa = rupeesToPaisa(item.unitPrice);
      const totalPaisa = calculateItemTotalPaisa(item.quantity, unitPricePaisa);
      return { itemName: name, quantity: item.quantity, unitPricePaisa, totalPaisa };
    });

    const subtotalPaisa = calculateTransactionSubtotalPaisa(itemsDataPaisa.map(i => i.totalPaisa));
    const txDate = input.date || existingTx.date;
    const notes = input.notes || null;

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      // Delete old line items
      db.run(`DELETE FROM transaction_items WHERE transaction_id = ?;`, [id]);

      // Update header
      const txInfo = db.exec(`PRAGMA table_info(transactions);`);
      const cols = txInfo.length > 0 ? txInfo[0].values.map((col: any) => col[1] as string) : [];
      const hasUpdatedAt = cols.includes('updated_at');

      if (hasUpdatedAt) {
        db.run(
          `UPDATE transactions SET date = ?, subtotal = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;`,
          [txDate, subtotalPaisa, notes, id]
        );
      } else {
        db.run(
          `UPDATE transactions SET date = ?, subtotal = ?, notes = ? WHERE id = ?;`,
          [txDate, subtotalPaisa, notes, id]
        );
      }

      // Re-insert updated line items
      for (const item of itemsDataPaisa) {
        db.run(
          `INSERT INTO transaction_items (transaction_id, item_name, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?);`,
          [id, item.itemName, item.quantity, item.unitPricePaisa, item.totalPaisa]
        );
      }

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      const updated = this.getTransaction(id);
      if (!updated) {
        throw new Error('Failed to retrieve updated transaction');
      }
      return updated;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }
}
