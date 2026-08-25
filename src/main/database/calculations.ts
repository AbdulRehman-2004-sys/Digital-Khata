import { KhataSummary } from '../../types';

/**
 * Converts a Pakistani Rupee amount (floating or integer) to integer Paisa.
 * Example: Rs 500 => 50000 Paisa. Rs 500.50 => 50050 Paisa.
 */
export function rupeesToPaisa(rupees: number): number {
  if (typeof rupees !== 'number' || isNaN(rupees)) {
    throw new Error('Invalid rupee amount: value must be a valid number');
  }
  return Math.round(rupees * 100);
}

/**
 * Converts an integer Paisa amount to Pakistani Rupees (2 decimal places precision).
 * Example: 50000 Paisa => 500 PKR.
 */
export function paisaToRupees(paisa: number): number {
  if (typeof paisa !== 'number' || isNaN(paisa)) {
    return 0;
  }
  return Number((paisa / 100).toFixed(2));
}

/**
 * Business Rule 1: Item Total = quantity * unitPricePaisa
 * Quantity may be fractional (e.g. 5.5 kg, 2.25 kg).
 * Result is rounded to integer Paisa.
 */
export function calculateItemTotalPaisa(quantity: number, unitPricePaisa: number): number {
  if (typeof quantity !== 'number' || isNaN(quantity) || quantity <= 0) {
    throw new Error('Quantity must be a positive number greater than 0');
  }
  if (typeof unitPricePaisa !== 'number' || isNaN(unitPricePaisa) || unitPricePaisa < 0) {
    throw new Error('Unit price must be a non-negative number');
  }

  return Math.round(quantity * unitPricePaisa);
}

/**
 * Business Rule 2: Transaction Subtotal = SUM(all TransactionItem.total)
 */
export function calculateTransactionSubtotalPaisa(itemsTotalPaisa: number[]): number {
  return itemsTotalPaisa.reduce((sum, total) => sum + total, 0);
}

/**
 * Business Rule 3, 4, 5 & Requirement 15: Khata Summary
 * Outstanding Balance = Total Khata Transactions - Total Payments
 */
export function computeKhataSummary(
  totalTransactionsPaisa: number,
  totalPaymentsPaisa: number
): {
  totalTransactionsPaisa: number;
  totalPaymentsPaisa: number;
  outstandingBalancePaisa: number;
  summaryRupees: KhataSummary;
} {
  const outstandingPaisa = totalTransactionsPaisa - totalPaymentsPaisa;

  return {
    totalTransactionsPaisa,
    totalPaymentsPaisa,
    outstandingBalancePaisa: outstandingPaisa,
    summaryRupees: {
      totalTransactions: paisaToRupees(totalTransactionsPaisa),
      totalPayments: paisaToRupees(totalPaymentsPaisa),
      outstandingBalance: paisaToRupees(outstandingPaisa)
    }
  };
}
