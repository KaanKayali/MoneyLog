export type Currency = 'CHF' | 'EUR' | 'USD' | 'GBP';

export interface CurrencyConfig {
  code: Currency;
  symbol: string;
  rateToCHF: number; // base: 1 CHF
}

export const CURRENCY_RATES: Record<Currency, number> = {
  CHF: 1.0,
  EUR: 1.05, // 1 CHF ≈ 1.05 EUR
  USD: 1.13, // 1 CHF ≈ 1.13 USD
  GBP: 0.89  // 1 CHF ≈ 0.89 GBP
};

export interface Transaction {
  id: string;
  userId: string;
  amount: number; // positive = income, negative = expense
  type: 'expense' | 'income';
  category: string;
  source: string;
  description: string;
  timestamp: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  currentBalance: number; // stored in base CHF
  initialBalanceSet: boolean;
  currency: Currency;
  createdAt: string;
}
