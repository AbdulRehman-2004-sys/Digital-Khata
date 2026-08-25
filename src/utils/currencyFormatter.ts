/**
 * Centralized Currency Formatter for Khata Application.
 * Standardizes monetary formatting across all UI components based on configured currency symbol.
 */
export function formatCurrency(amount: number | null | undefined, symbol: string = 'Rs.'): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return `${symbol} 0`;
  }

  const roundedAmount = Number(amount.toFixed(2));
  const isNegative = roundedAmount < 0;
  const absAmount = Math.abs(roundedAmount);

  const formattedNum = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const sign = isNegative ? '-' : '';
  const cleanSymbol = symbol ? symbol.trim() : 'Rs.';

  return `${sign}${cleanSymbol} ${formattedNum}`;
}

export default formatCurrency;
