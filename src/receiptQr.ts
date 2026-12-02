import { CURRENCY_RATES, type Currency } from './types';

export interface ReceiptQrData {
  merchant: string;
  amount: number;
  currency?: Currency;
}

const currencyCodes = ['CHF', 'EUR', 'USD', 'GBP'] as const;
const merchantKeys = new Set([
  'merchant', 'merchantname', 'store', 'storename', 'shop', 'shopname',
  'retailer', 'retailername', 'seller', 'laden', 'geschaeft', 'händler', 'haendler', 'firma'
]);
const amountKeys = new Set([
  'amount', 'amountpaid', 'paidamount', 'total', 'totalamount', 'totalprice',
  'grandtotal', 'receipttotal', 'totalbetrag', 'endbetrag', 'summe', 'betrag', 'zuzahlen'
]);

const normalizeKey = (key: string) => key.toLowerCase().replace(/[\s_-]/g, '');

const parseAmount = (value: unknown): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value !== 'string') return null;

  const cleaned = value.trim().replace(/^[A-Z]{3}\s*/i, '').replace(/\s*[A-Z]{3}$/i, '').replace(/[’']/g, '');
  const numeric = cleaned.replace(/[^\d.,+-]/g, '');
  if (!/\d/.test(numeric)) return null;

  const lastComma = numeric.lastIndexOf(',');
  const lastDot = numeric.lastIndexOf('.');
  let normalized = numeric;
  if (lastComma >= 0 && lastDot >= 0) {
    const decimalSeparator = lastComma > lastDot ? ',' : '.';
    const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';
    normalized = numeric.split(thousandsSeparator).join('').replace(decimalSeparator, '.');
  } else if (lastComma >= 0 || lastDot >= 0) {
    const separator = lastComma >= 0 ? ',' : '.';
    const parts = numeric.split(separator);
    if (parts.length > 2) {
      const decimalPart = parts.pop() ?? '';
      normalized = `${parts.join('')}.${decimalPart}`;
    } else {
      const decimalDigits = parts[1]?.length ?? 0;
      normalized = decimalDigits === 3 ? parts.join('') : parts.join('.');
    }
  }

  const amount = Number.parseFloat(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

const findCurrency = (value: string): Currency | undefined => {
  const currencyCode = currencyCodes.find((code) => new RegExp(`\\b${code}\\b`, 'i').test(value));
  return currencyCode;
};

const getJsonReceipt = (payload: unknown): ReceiptQrData | null => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;

  let merchant: string | undefined;
  let amount: number | null = null;
  let currency: Currency | undefined;
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    for (const [key, nestedValue] of Object.entries(value)) {
      const normalizedKey = normalizeKey(key);
      if (merchantKeys.has(normalizedKey) && typeof nestedValue === 'string') {
        merchant = nestedValue.trim() || merchant;
      }
      if (amountKeys.has(normalizedKey) && amount === null) {
        amount = parseAmount(nestedValue);
      }
      if (normalizedKey === 'currency' && typeof nestedValue === 'string') {
        currency = findCurrency(nestedValue);
      }
      visit(nestedValue);
    }
  };
  visit(payload);

  return merchant && amount !== null ? { merchant, amount, currency } : null;
};

export const parseReceiptQr = (rawValue: string): ReceiptQrData | null => {
  const value = rawValue.trim();
  if (!value || /^https?:\/\//i.test(value) || /^SPC\n/i.test(value)) return null;

  try {
    const jsonData = getJsonReceipt(JSON.parse(value) as unknown);
    if (jsonData) return jsonData;
  } catch {
    // QR contents are often plain text rather than JSON.
  }

  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const merchantLine = lines.find((line) =>
    /^(?:merchant|store|shop|retailer|seller|laden|geschäft|geschaeft|händler|haendler|firma)\s*[:=]\s*.+$/i.test(line)
  );
  const merchant = merchantLine
    ? merchantLine.replace(/^[^:=]+[:=]\s*/, '').trim()
    : lines.find((line) => !/[:=]/.test(line) && !/^https?:\/\//i.test(line) && line.length <= 100);

  const amountLine = lines.find((line) =>
    /(?:total|grand\s*total|total\s*amount|totalbetrag|endbetrag|summe|betrag|amount|zu\s*zahlen)\s*[:=]?\s*(?:CHF|EUR|USD|GBP)?\s*[+-]?\d/i.test(line)
  );
  const amountMatch = amountLine?.match(
    /(?:total|grand\s*total|total\s*amount|totalbetrag|endbetrag|summe|betrag|amount|zu\s*zahlen)\s*[:=]?\s*((?:CHF|EUR|USD|GBP)\s*)?([+-]?\d[\d'’., ]*)(?:\s*(CHF|EUR|USD|GBP))?/i
  );
  const amount = parseAmount(amountMatch?.[2]);

  if (!merchant || amount === null) return null;
  const currency = findCurrency(`${amountMatch?.[1] ?? ''} ${amountMatch?.[3] ?? ''} ${value}`);
  return { merchant, amount, currency };
};

export const convertReceiptAmount = (receipt: ReceiptQrData, selectedCurrency: Currency): number => {
  if (!receipt.currency) return receipt.amount;
  const amountInCHF = receipt.amount / CURRENCY_RATES[receipt.currency];
  return amountInCHF * CURRENCY_RATES[selectedCurrency];
};
