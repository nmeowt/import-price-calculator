export type SupportedCurrency = "CNY" | "USD" | "JPY" | "KRW" | "THB" | "EUR";
export type QuoteCurrency = "VND";

export const SUPPORTED_BASE_CURRENCIES: readonly SupportedCurrency[] = ["CNY", "USD", "JPY", "KRW", "THB", "EUR"];
export const QUOTE_CURRENCY: QuoteCurrency = "VND";

const SUPPORTED_CURRENCY_CODES = new Set<string>([...SUPPORTED_BASE_CURRENCIES, QUOTE_CURRENCY]);

export function normalizeCurrencyCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isSupportedBaseCurrency(value: string): value is SupportedCurrency {
  return (SUPPORTED_BASE_CURRENCIES as readonly string[]).includes(value);
}

export function isSupportedCurrencyCode(value: string): boolean {
  return SUPPORTED_CURRENCY_CODES.has(value);
}
