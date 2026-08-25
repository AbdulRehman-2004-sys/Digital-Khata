import { BrowserWindow } from 'electron';
import { Customer, Transaction, Payment } from '../../types';

export interface ReceiptData {
  shopSettings: Record<string, string>;
  customer: Customer;
  transaction?: Transaction;
  payment?: Payment;
  type: 'TRANSACTION' | 'PAYMENT' | 'STATEMENT';
}

export interface ReportData {
  shopName: string;
  shopLogo?: string;
  shopAddress?: string;
  shopPhone?: string;
  reportDateStr: string;
  totalCustomers: number;
  totalCreditSales: number;
  totalCashReceived: number;
  totalOutstanding: number;
  customers: Array<{
    name: string;
    phone: string;
    totalCredit: number;
    totalPaid: number;
    outstandingBalance: number;
  }>;
}

export interface CustomerReportData {
  shopName: string;
  shopLogo?: string;
  shopAddress?: string;
  shopPhone?: string;
  customerName: string;
  customerPhone: string;
  reportDateStr: string;
  filterLabel: string;
  totalCredit: number;
  totalPaid: number;
  outstandingBalance: number;
  historyItems: Array<{
    date: string;
    type: 'CREDIT' | 'PAYMENT';
    amount: number;
    runningBalance: number;
    items?: Array<{
      itemName: string;
      quantity: string;
      unitPrice: number;
      total: number;
    }>;
    notes?: string;
  }>;
}

export class PrintingService {
  /**
   * Generates formatted HTML for receipt/statement printing
   */
  public generateReceiptHtml(data: ReceiptData): string {
    const shopName = data.shopSettings.shopName || 'Khata Shop';
    const shopPhone = data.shopSettings.shopPhone || '';
    const shopAddress = data.shopSettings.shopAddress || '';
    const dateStr = new Date().toLocaleString();

    let contentHtml = '';

    if (data.type === 'TRANSACTION' && data.transaction) {
      const itemsList = (data.transaction.items || [])
        .map(
          (item) => `
        <tr>
          <td style="padding: 4px 0; border-bottom: 1px dashed #ccc;">${item.itemName}</td>
          <td style="text-align: center; padding: 4px 0; border-bottom: 1px dashed #ccc;">${item.quantity}</td>
          <td style="text-align: right; padding: 4px 0; border-bottom: 1px dashed #ccc;">Rs. ${item.unitPrice.toLocaleString()}</td>
          <td style="text-align: right; padding: 4px 0; border-bottom: 1px dashed #ccc;">Rs. ${item.total.toLocaleString()}</td>
        </tr>
      `
        )
        .join('');

      contentHtml = `
        <h3 style="margin-bottom: 5px; text-align: center;">CREDIT TRANSACTION RECEIPT</h3>
        <p style="margin: 2px 0;"><strong>Date:</strong> ${new Date(data.transaction.date).toLocaleString()}</p>
        <p style="margin: 2px 0;"><strong>Transaction ID:</strong> #${data.transaction.id}</p>
        <hr style="border: 0; border-top: 1px solid #000;" />
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
          <thead>
            <tr style="border-bottom: 1px solid #000;">
              <th>Item</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Price</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsList}
          </tbody>
        </table>
        <div style="margin-top: 10px; text-align: right; font-size: 14px;">
          <p style="margin: 3px 0;"><strong>Subtotal:</strong> Rs. ${data.transaction.subtotal.toLocaleString()}</p>
          ${
            data.transaction.paymentReceived && data.transaction.paymentReceived > 0
              ? `<p style="margin: 3px 0;"><strong>Paid:</strong> Rs. ${data.transaction.paymentReceived.toLocaleString()}</p>`
              : ''
          }
          <p style="margin: 5px 0; font-size: 16px;"><strong>Customer Outstanding:</strong> Rs. ${data.customer.outstandingBalance.toLocaleString()}</p>
        </div>
      `;
    } else if (data.type === 'PAYMENT' && data.payment) {
      contentHtml = `
        <h3 style="margin-bottom: 5px; text-align: center;">PAYMENT RECEIPT</h3>
        <p style="margin: 2px 0;"><strong>Date:</strong> ${new Date(data.payment.date).toLocaleString()}</p>
        <p style="margin: 2px 0;"><strong>Receipt ID:</strong> PAY-#${data.payment.id}</p>
        <hr style="border: 0; border-top: 1px solid #000;" />
        <div style="margin: 15px 0; font-size: 16px; text-align: center; border: 1px solid #000; padding: 10px;">
          <p style="margin: 0; text-transform: uppercase;">Amount Received</p>
          <h2 style="margin: 5px 0;">Rs. ${data.payment.amount.toLocaleString()}</h2>
          ${data.payment.notes ? `<p style="margin: 0; font-size: 12px; font-style: italic;">Note: ${data.payment.notes}</p>` : ''}
        </div>
        <div style="text-align: right; font-size: 14px;">
          <p style="margin: 5px 0; font-size: 15px;"><strong>New Outstanding Balance:</strong> Rs. ${data.customer.outstandingBalance.toLocaleString()}</p>
        </div>
      `;
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Print Receipt</title>
        <style>
          body {
            font-family: 'Courier New', Courier, monospace, sans-serif;
            width: 80mm;
            margin: 0 auto;
            padding: 10px;
            color: #000;
          }
          .header { text-align: center; margin-bottom: 10px; }
          .header h2 { margin: 0; font-size: 18px; text-transform: uppercase; }
          .header p { margin: 2px 0; font-size: 12px; }
          .footer { text-align: center; margin-top: 20px; font-size: 11px; border-top: 1px dashed #000; padding-top: 5px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>${shopName}</h2>
          ${shopPhone ? `<p>Phone: ${shopPhone}</p>` : ''}
          ${shopAddress ? `<p>${shopAddress}</p>` : ''}
        </div>
        <hr style="border: 0; border-top: 1px solid #000;" />
        <p style="margin: 3px 0;"><strong>Customer:</strong> ${data.customer.name}</p>
        <p style="margin: 3px 0;"><strong>Phone:</strong> ${data.customer.phone}</p>
        <hr style="border: 0; border-top: 1px dashed #000;" />

        ${contentHtml}

        <div class="footer">
          <p>Thank you for your business!</p>
          <p>Printed on ${dateStr}</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generates clean HTML report for PDF exporting
   */
  public generateReportHtml(data: ReportData): string {
    const shopName = data.shopName || 'Khata Shop';
    const shopPhone = data.shopPhone || '';
    const shopAddress = data.shopAddress || '';
    const reportDateStr = data.reportDateStr || new Date().toLocaleString();

    const customerRows = (data.customers || [])
      .map(
        (c, idx) => `
        <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; font-weight: 700; color: #0f172a;">${c.name}</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #475569;">${c.phone}</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #334155;">Rs. ${c.totalCredit.toLocaleString()}</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #059669;">Rs. ${c.totalPaid.toLocaleString()}</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 800; color: #dc2626;">Rs. ${c.outstandingBalance.toLocaleString()}</td>
        </tr>
      `
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Khata Ledger Report</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 32px;
            background: #ffffff;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #0f172a;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .shop-title {
            font-size: 24px;
            font-weight: 900;
            color: #0f172a;
            margin: 0;
            letter-spacing: -0.5px;
          }
          .shop-sub {
            font-size: 12px;
            color: #64748b;
            margin: 3px 0 0 0;
            font-weight: 600;
          }
          .report-meta {
            text-align: right;
          }
          .report-meta h2 {
            margin: 0;
            font-size: 16px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #0f172a;
          }
          .report-meta p {
            margin: 4px 0 0 0;
            font-size: 11px;
            color: #64748b;
            font-weight: 600;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            margin-top: 10px;
            margin-bottom: 24px;
          }
          th {
            background: #0f172a;
            color: #ffffff;
            text-transform: uppercase;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.5px;
            padding: 12px 14px;
            text-align: left;
          }
          th.right { text-align: right; }
          .footer {
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
            padding-top: 16px;
            font-weight: 600;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="shop-title">${shopName}</h1>
            ${shopPhone ? `<p class="shop-sub">Phone: ${shopPhone}</p>` : ''}
            ${shopAddress ? `<p class="shop-sub">Address: ${shopAddress}</p>` : ''}
          </div>
          <div class="report-meta">
            <h2>Customer Ledger Summary</h2>
            <p>Generated: ${reportDateStr}</p>
          </div>
        </div>

        <div style="display: flex; gap: 12px; margin-bottom: 24px;">
          <div style="flex: 1; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b;">Total Customers</div>
            <div style="font-size: 20px; font-weight: 900; color: #0f172a; margin-top: 4px;">${data.totalCustomers}</div>
          </div>
          <div style="flex: 1; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b;">Total Credit Sales</div>
            <div style="font-size: 20px; font-weight: 900; color: #0f172a; margin-top: 4px;">Rs. ${data.totalCreditSales.toLocaleString()}</div>
          </div>
          <div style="flex: 1; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b;">Total Cash Received</div>
            <div style="font-size: 20px; font-weight: 900; color: #059669; margin-top: 4px;">Rs. ${data.totalCashReceived.toLocaleString()}</div>
          </div>
          <div style="flex: 1; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b;">Total Outstanding</div>
            <div style="font-size: 20px; font-weight: 900; color: #dc2626; margin-top: 4px;">Rs. ${data.totalOutstanding.toLocaleString()}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Phone Number</th>
              <th class="right">Total Credit Sales</th>
              <th class="right">Total Cash Received</th>
              <th class="right">Outstanding Balance</th>
            </tr>
          </thead>
          <tbody>
            ${customerRows}
          </tbody>
        </table>

        <div class="footer">
          Khata Customer Ledger System • Confidential Financial Report Statement
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generates clean HTML statement report for an individual customer
   */
  public generateCustomerReportHtml(data: CustomerReportData): string {
    const shopName = data.shopName || 'Khata Shop';
    const shopPhone = data.shopPhone || '';
    const shopAddress = data.shopAddress || '';
    const reportDateStr = data.reportDateStr || new Date().toLocaleString();
    const filterLabel = data.filterLabel || 'All History';

    const historyRows = (data.historyItems || [])
      .map((item, idx) => {
        const isCredit = item.type === 'CREDIT';
        let formattedDate = item.date;
        try {
          formattedDate = new Date(item.date).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          });
        } catch (_) {}

        let detailsHtml = '';
        if (isCredit && item.items && item.items.length > 0) {
          const itemLines = item.items
            .map(
              it => `<div style="font-size: 11px; color: #334155; margin-top: 2px;">• <strong>${it.itemName}</strong> (${it.quantity}) @ Rs. ${it.unitPrice.toLocaleString()} = Rs. ${it.total.toLocaleString()}</div>`
            )
            .join('');
          detailsHtml = `<div>${itemLines}</div>`;
        } else if (!isCredit && item.notes) {
          detailsHtml = `<div style="font-size: 11px; color: #475569; font-style: italic;">Note: ${item.notes}</div>`;
        } else {
          detailsHtml = `<div style="font-size: 11px; color: #64748b;">${isCredit ? 'Credit Transaction' : 'Cash Payment'}</div>`;
        }

        const typeBadge = isCredit
          ? `<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 2px 8px; font-size: 10px; font-weight: 800; border-radius: 4px;">CREDIT</span>`
          : `<span style="background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; padding: 2px 8px; font-size: 10px; font-weight: 800; border-radius: 4px;">PAYMENT</span>`;

        const creditAmountStr = isCredit ? `Rs. ${item.amount.toLocaleString()}` : '-';
        const paidAmountStr = !isCredit ? `Rs. ${item.amount.toLocaleString()}` : '-';

        return `
          <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #334155; white-space: nowrap;">${formattedDate}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">${typeBadge}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0;">${detailsHtml}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: ${isCredit ? '#dc2626' : '#94a3b8'};">${creditAmountStr}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: ${!isCredit ? '#059669' : '#94a3b8'};">${paidAmountStr}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 800; color: #0f172a; white-space: nowrap;">Rs. ${item.runningBalance.toLocaleString()}</td>
          </tr>
        `;
      })
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Customer Khata Statement - ${data.customerName}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 32px;
            background: #ffffff;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #0f172a;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .shop-title {
            font-size: 24px;
            font-weight: 900;
            color: #0f172a;
            margin: 0;
            letter-spacing: -0.5px;
          }
          .shop-sub {
            font-size: 12px;
            color: #64748b;
            margin: 3px 0 0 0;
            font-weight: 600;
          }
          .report-meta {
            text-align: right;
          }
          .report-meta h2 {
            margin: 0;
            font-size: 16px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #0f172a;
          }
          .report-meta p {
            margin: 4px 0 0 0;
            font-size: 11px;
            color: #64748b;
            font-weight: 600;
          }
          .customer-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            padding: 16px;
            margin-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .cust-info h3 {
            margin: 0;
            font-size: 18px;
            font-weight: 800;
            color: #0f172a;
          }
          .cust-info p {
            margin: 4px 0 0 0;
            font-size: 12px;
            color: #475569;
            font-weight: 600;
          }
          .filter-badge {
            background: #0f172a;
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            padding: 6px 12px;
            border-radius: 6px;
            letter-spacing: 0.3px;
          }
          .summary-cards {
            display: flex;
            gap: 12px;
            margin-bottom: 24px;
          }
          .card {
            flex: 1;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            padding: 12px 14px;
          }
          .card-lbl {
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            color: #64748b;
          }
          .card-val {
            font-size: 18px;
            font-weight: 900;
            margin-top: 4px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            margin-bottom: 24px;
          }
          th {
            background: #0f172a;
            color: #ffffff;
            text-transform: uppercase;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.5px;
            padding: 10px 12px;
            text-align: left;
          }
          th.right { text-align: right; }
          th.center { text-align: center; }
          .footer {
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
            padding-top: 16px;
            font-weight: 600;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1 class="shop-title">${shopName}</h1>
            ${shopPhone ? `<p class="shop-sub">Phone: ${shopPhone}</p>` : ''}
            ${shopAddress ? `<p class="shop-sub">Address: ${shopAddress}</p>` : ''}
          </div>
          <div class="report-meta">
            <h2>Customer Khata Statement</h2>
            <p>Generated: ${reportDateStr}</p>
          </div>
        </div>

        <div class="customer-box">
          <div class="cust-info">
            <h3>Customer: ${data.customerName}</h3>
            <p>Phone Number: ${data.customerPhone}</p>
          </div>
          <div class="filter-badge">
            Filter: ${filterLabel}
          </div>
        </div>

        <div class="summary-cards">
          <div class="card">
            <div class="card-lbl">Total Credit Sales</div>
            <div class="card-val" style="color: #0f172a;">Rs. ${data.totalCredit.toLocaleString()}</div>
          </div>
          <div class="card">
            <div class="card-lbl">Total Cash Received</div>
            <div class="card-val" style="color: #059669;">Rs. ${data.totalPaid.toLocaleString()}</div>
          </div>
          <div class="card">
            <div class="card-lbl">Current Outstanding Balance</div>
            <div class="card-val" style="color: #dc2626;">Rs. ${data.outstandingBalance.toLocaleString()}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th class="center">Type</th>
              <th>Description / Line Items</th>
              <th class="right">Credit (+)</th>
              <th class="right">Payment (-)</th>
              <th class="right">Running Balance</th>
            </tr>
          </thead>
          <tbody>
            ${historyRows.length > 0 ? historyRows : `
              <tr>
                <td colspan="6" style="padding: 24px; text-align: center; color: #64748b; font-weight: 600;">
                  No Khata history entries found for the selected filter range.
                </td>
              </tr>
            `}
          </tbody>
        </table>

        <div class="footer">
          Khata Customer Ledger System • Confidential Financial Statement for ${data.customerName}
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generates PDF buffer directly for exporting individual customer report to disk
   */
  public async generateCustomerReportPdfBuffer(data: CustomerReportData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const html = this.generateCustomerReportHtml(data);
        const printWindow = new BrowserWindow({
          show: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        });

        printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

        printWindow.webContents.on('did-finish-load', async () => {
          try {
            const pdfBuffer = await printWindow.webContents.printToPDF({
              margins: { marginType: 'default' },
              printBackground: true,
              pageSize: 'A4'
            });
            printWindow.close();
            resolve(pdfBuffer);
          } catch (pdfErr) {
            printWindow.close();
            reject(pdfErr);
          }
        });
      } catch (err: any) {
        reject(err);
      }
    });
  }

  /**
   * Generates PDF buffer directly for exporting to disk
   */
  public async generateReportPdfBuffer(data: ReportData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const html = this.generateReportHtml(data);
        const printWindow = new BrowserWindow({
          show: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        });

        printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

        printWindow.webContents.on('did-finish-load', async () => {
          try {
            const pdfBuffer = await printWindow.webContents.printToPDF({
              margins: { marginType: 'default' },
              printBackground: true,
              pageSize: 'A4'
            });
            printWindow.close();
            resolve(pdfBuffer);
          } catch (pdfErr) {
            printWindow.close();
            reject(pdfErr);
          }
        });
      } catch (err: any) {
        reject(err);
      }
    });
  }

  /**
   * Triggers silent or dialog print via hidden Electron window
   */
  public async printReceipt(data: ReceiptData, silent: boolean = false): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        const html = this.generateReceiptHtml(data);
        const printWindow = new BrowserWindow({
          show: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        });

        printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

        printWindow.webContents.on('did-finish-load', () => {
          printWindow.webContents.print(
            {
              silent,
              printBackground: true,
              margins: { marginType: 'none' }
            },
            (success, errorType) => {
              printWindow.close();
              if (!success) {
                reject(new Error(`Printing failed: ${errorType}`));
              } else {
                resolve(true);
              }
            }
          );
        });
      } catch (err: any) {
        reject(err);
      }
    });
  }
}
