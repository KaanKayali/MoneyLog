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

export const PAYMENT_METHODS = ['credit-card', 'twint', 'cash'] as const;
export type PaymentMethod = typeof PAYMENT_METHODS[number];

interface TransactionBase {
  id: string;
  userId: string;
  timestamp: string;
  createdAt: number;
}

export interface FinancialTransaction extends TransactionBase {
  type: 'expense' | 'income';
  amount: number; // positive = income, negative = expense
  category: string;
  paymentMethod: PaymentMethod;
  source: string;
  description: string;
  kind?: never;
}

export interface BalanceAdjustment extends TransactionBase {
  type: 'balance-adjustment';
  kind: 'balance-adjustment';
  balanceBefore: number;
  balanceAfter: number;
}

export type Transaction = FinancialTransaction | BalanceAdjustment;
export type TransactionUpdate = Pick<
  FinancialTransaction,
  'amount' | 'type' | 'category' | 'paymentMethod' | 'description' | 'source' | 'timestamp'
>;

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  currentBalance: number; // stored in base CHF
  initialBalanceSet: boolean;
  lastBalanceAdjustmentAt?: number;
  currency: Currency;
  createdAt: string;
}
