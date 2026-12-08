import { z } from 'zod';
import { slugify } from './finance-accounts';
import { readFinancialAmount } from './financial-sanitizer';
import type { FinancialData } from './finance-calculations/shared/types';

export const financialAmount = z.union([z.number(), z.string()]).nullish()
  .refine((value) => !Number.isNaN(readFinancialAmount(value)), 'Introduce un importe válido.');

export type AccountInput = {
  name: string;
  periodoActual?: number | string | null;
  periodoAnterior?: number | string | null;
};

export function toFinancialPeriods(rows: AccountInput[]): FinancialData['balanceSheet'] {
  const periods: FinancialData['balanceSheet'] = { periodoActual: {}, periodoAnterior: {} };
  for (const row of rows) {
    const account = slugify(row.name);
    if (!account) continue;
    for (const period of ['periodoActual', 'periodoAnterior'] as const) {
      const amount = readFinancialAmount(row[period]);
      if (amount !== undefined && Number.isFinite(amount)) {
        const previous = Object.prototype.hasOwnProperty.call(periods[period], account) ? periods[period][account] : 0;
        Object.defineProperty(periods[period], account, { value: previous + amount, enumerable: true, configurable: true });
      }
    }
  }
  return periods;
}
