import { DatabaseConnection } from '../connection';
import { Customer, CreateCustomerInput } from '../../../types';

export class CustomerRepository {
  constructor(private dbConn: DatabaseConnection) {}

  public createCustomer(input: CreateCustomerInput): Customer {
    const name = input.name ? input.name.trim() : '';
    const phone = input.phone ? input.phone.trim() : '';

    if (!name) throw new Error('Customer name is required');
    if (!phone) throw new Error('Customer phone number is required');

    const db = this.dbConn.getDb();
    db.run('BEGIN TRANSACTION;');

    try {
      db.run(
        `INSERT INTO customers (name, phone, created_at, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
        [name, phone]
      );

      const res = db.exec('SELECT last_insert_rowid() as id;');
      const customerId = res[0].values[0][0] as number;

      // Automatically create 1 active Khata for this customer (1 Customer -> 1 Khata)
      db.run(
        `INSERT INTO khatas (customer_id, created_at, updated_at) VALUES (?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
        [customerId]
      );

      const khataRes = db.exec('SELECT last_insert_rowid() as id;');
      const khataId = khataRes[0].values[0][0] as number;

      db.run('COMMIT;');
      this.dbConn.saveToDisk();

      const customer = this.getCustomer(customerId);
      if (!customer) {
        throw new Error('Failed to retrieve newly created customer');
      }

      return {
        ...customer,
        khataId
      };
    } catch (err) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  }

  public getCustomer(id: number): Customer | null {
    const db = this.dbConn.getDb();
    const stmt = db.prepare(`
      SELECT c.id, c.name, c.phone, c.created_at, c.updated_at, k.id as khata_id
      FROM customers c
      LEFT JOIN khatas k ON k.customer_id = c.id
      WHERE c.id = ?;
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject();
    stmt.free();

    return {
      id: row.id as number,
      name: row.name as string,
      phone: row.phone as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      khataId: row.khata_id as number,
      totalCredit: 0,
      totalPaid: 0,
      outstandingBalance: 0
    };
  }

  public getCustomers(searchQuery?: string): Customer[] {
    const db = this.dbConn.getDb();
    const query = searchQuery ? searchQuery.trim() : '';

    let sql = `
      SELECT c.id, c.name, c.phone, c.created_at, c.updated_at, k.id as khata_id
      FROM customers c
      LEFT JOIN khatas k ON k.customer_id = c.id
    `;
    const params: any[] = [];

    if (query) {
      sql += ` WHERE c.name LIKE ? OR c.phone LIKE ?`;
      params.push(`%${query}%`, `%${query}%`);
    }

    sql += ` ORDER BY c.name ASC;`;

    let res;
    if (params.length > 0) {
      const stmt = db.prepare(sql);
      stmt.bind(params);
      const rows: any[] = [];
      while (stmt.step()) {
        const obj = stmt.getAsObject();
        rows.push([obj.id, obj.name, obj.phone, obj.created_at, obj.updated_at, obj.khata_id]);
      }
      stmt.free();
      if (rows.length === 0) return [];
      res = [{ values: rows }];
    } else {
      res = db.exec(sql);
      if (res.length === 0) return [];
    }

    return res[0].values.map((row: any) => ({
      id: row[0] as number,
      name: row[1] as string,
      phone: row[2] as string,
      createdAt: row[3] as string,
      updatedAt: row[4] as string,
      khataId: row[5] as number,
      totalCredit: 0,
      totalPaid: 0,
      outstandingBalance: 0
    }));
  }

  public updateCustomer(id: number, input: Partial<CreateCustomerInput>): Customer {
    const customer = this.getCustomer(id);
    if (!customer) {
      throw new Error(`Customer with ID ${id} not found`);
    }

    const name = input.name !== undefined ? input.name.trim() : customer.name;
    const phone = input.phone !== undefined ? input.phone.trim() : customer.phone;

    if (!name) throw new Error('Customer name cannot be empty');
    if (!phone) throw new Error('Customer phone number cannot be empty');

    const db = this.dbConn.getDb();
    db.run(
      `UPDATE customers SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;`,
      [name, phone, id]
    );

    this.dbConn.saveToDisk();
    return this.getCustomer(id)!;
  }

  public deleteCustomer(id: number): boolean {
    const customer = this.getCustomer(id);
    if (!customer) return false;

    const db = this.dbConn.getDb();

    // Financial History Safety Protection Check
    if (customer.khataId) {
      const txCountRes = db.exec(`SELECT COUNT(*) FROM transactions WHERE khata_id = ${customer.khataId};`);
      const txCount = txCountRes.length > 0 ? (txCountRes[0].values[0][0] as number) : 0;

      const payCountRes = db.exec(`SELECT COUNT(*) FROM payments WHERE khata_id = ${customer.khataId};`);
      const payCount = payCountRes.length > 0 ? (payCountRes[0].values[0][0] as number) : 0;

      if (txCount > 0 || payCount > 0) {
        throw new Error('This customer has Khata history (transactions or payments) and cannot be deleted.');
      }
    }

    db.run(`DELETE FROM customers WHERE id = ?;`, [id]);
    this.dbConn.saveToDisk();
    return true;
  }
}
