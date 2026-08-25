import { DatabaseConnection } from '../connection';
import { Payment, CreatePaymentInput } from '../../../types';
import { rupeesToPaisa, paisaToRupees } from '../calculations';

export class PaymentRepository {
  constructor(private dbConn: DatabaseConnection) {}

  public createPayment(input: CreatePaymentInput): Payment {
    const db = this.dbConn.getDb();

    let targetKhataId = input.khataId;
    if (!targetKhataId && input.customerId) {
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

    if (typeof input.amount !== 'number' || isNaN(input.amount) || input.amount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    db.run('BEGIN TRANSACTION;');

    try {
      // 1. Calculate live outstanding balance inside SQLite main process (Rule 4 & Rule 11)
      const txSumRes = db.exec(`SELECT COALESCE(SUM(subtotal), 0) FROM transactions WHERE khata_id = ${targetKhataId};`);
      const txSumPaisa = txSumRes.length > 0 ? (txSumRes[0].values[0][0] as number) : 0;

      const paySumRes = db.exec(`SELECT COALESCE(SUM(amount), 0) FROM payments WHERE khata_id = ${targetKhataId};`);
      const paySumPaisa = paySumRes.length > 0 ? (paySumRes[0].values[0][0] as number) : 0;

      const outstandingPaisa = txSumPaisa - paySumPaisa;
      const outstandingRupees = paisaToRupees(outstandingPaisa);

      if (outstandingRupees <= 0) {
        throw new Error('No outstanding balance.');
      }

      if (input.amount > outstandingRupees) {
        throw new Error('Payment cannot be greater than the outstanding balance.');
      }

      const amountPaisa = rupeesToPaisa(input.amount);
      if (amountPaisa <= 0) {
        throw new Error('Payment amount must be greater than 0');
      }

      const payDate = input.date || new Date().toISOString();
      const notes = input.notes ? input.notes.trim() : null;

      // 2. Insert Payment with dynamic column inspection
      const payInfo = db.exec(`PRAGMA table_info(payments);`);
      const payCols = payInfo.length > 0 ? payInfo[0].values.map((col: any) => col[1] as string) : [];
      const payHasKhataId = payCols.includes('khata_id');
      const payHasCustomerId = payCols.includes('customer_id');
      const payHasCreatedAt = payCols.includes('created_at');

      let targetCustId = input.customerId;
      if (!targetCustId) {
        const cStmt = db.prepare(`SELECT customer_id FROM khatas WHERE id = ?;`);
        cStmt.bind([targetKhataId]);
        if (cStmt.step()) targetCustId = cStmt.getAsObject().customer_id as number;
        cStmt.free();
      }

      const payColNames: string[] = [];
      const payColVals: any[] = [];

      if (payHasKhataId) {
        payColNames.push('khata_id');
        payColVals.push(targetKhataId);
      }
      if (payHasCustomerId && targetCustId) {
        payColNames.push('customer_id');
        payColVals.push(targetCustId);
      }
      payColNames.push('amount');
      payColVals.push(amountPaisa);
      payColNames.push('date');
      payColVals.push(payDate);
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

      const res = db.exec('SELECT last_insert_rowid() as id;');
      const paymentId = res[0].values[0][0] as number;

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      const createdPayment = this.getPayment(paymentId);
      if (!createdPayment) {
        throw new Error('Failed to retrieve newly created payment');
      }

      return createdPayment;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }

  public getPayment(id: number): Payment | null {
    const db = this.dbConn.getDb();
    const stmt = db.prepare(`SELECT id, khata_id, amount, date, notes, created_at FROM payments WHERE id = ?;`);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject();
    stmt.free();

    return {
      id: row.id as number,
      khataId: row.khata_id as number,
      amount: paisaToRupees(row.amount as number),
      date: row.date as string,
      notes: row.notes as string || undefined,
      createdAt: row.created_at as string
    };
  }

  public getPaymentsByKhata(khataId: number): Payment[] {
    const db = this.dbConn.getDb();
    const res = db.exec(`
      SELECT id, khata_id, amount, date, notes, created_at
      FROM payments
      WHERE khata_id = ${khataId}
      ORDER BY date DESC, id DESC;
    `);

    if (res.length === 0) return [];

    return res[0].values.map((row: any) => ({
      id: row[0] as number,
      khataId: row[1] as number,
      amount: paisaToRupees(row[2] as number),
      date: row[3] as string,
      notes: row[4] as string || undefined,
      createdAt: row[5] as string
    }));
  }

  public deletePayment(id: number): boolean {
    const pay = this.getPayment(id);
    if (!pay) return false;

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      db.run(`DELETE FROM payments WHERE id = ?;`, [id]);

      db.run('COMMIT;');
      this.dbConn.saveToDisk();
      return true;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }

  public updatePayment(id: number, input: CreatePaymentInput): Payment {
    const existing = this.getPayment(id);
    if (!existing) {
      throw new Error(`Payment #${id} not found`);
    }

    if (typeof input.amount !== 'number' || isNaN(input.amount) || input.amount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    const amountPaisa = rupeesToPaisa(input.amount);
    const payDate = input.date || existing.date;
    const notes = input.notes ? input.notes.trim() : null;

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      db.run(
        `UPDATE payments SET amount = ?, date = ?, notes = ? WHERE id = ?;`,
        [amountPaisa, payDate, notes, id]
      );

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      const updated = this.getPayment(id);
      if (!updated) {
        throw new Error('Failed to retrieve updated payment');
      }
      return updated;
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }
}
