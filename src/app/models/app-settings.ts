export interface AppSettings {
  monthlyBudget: number;
  currency: CurrencyCode;
}

export const CURRENCY_CODES = ['VND', 'USD', 'CAD'] as const;
export type CurrencyCode = (typeof CURRENCY_CODES)[number];
