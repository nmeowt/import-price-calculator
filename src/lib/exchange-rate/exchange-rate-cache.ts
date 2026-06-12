import type { CachedExchangeRate } from "@/domain/exchange-rate-types";
import type { SupportedCurrency } from "@/domain/currencies";
import { isSupportedBaseCurrency } from "@/domain/currencies";
import { Decimal } from "@/lib/decimal/decimal-config";
import { isValidIsoDate } from "@/lib/exchange-rate/validate-exchange-rate";

export const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_KEY_PREFIX = "landed-cost-calculator:exchange-rate";
const DECIMAL_STRING_PATTERN = /^\d+(?:\.\d+)?$/u;

export function cacheKey(baseCurrency: SupportedCurrency): string {
  return `${CACHE_KEY_PREFIX}:${baseCurrency}:VND`;
}

/** A cache read result: fresh entries are usable now, stale ones only as a labeled fallback. */
export type CacheReadResult =
  | { state: "fresh"; entry: CachedExchangeRate }
  | { state: "stale"; entry: CachedExchangeRate }
  | { state: "missing" };

export function readCache(baseCurrency: SupportedCurrency, now: Date): CacheReadResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(cacheKey(baseCurrency));
  } catch {
    return { state: "missing" };
  }
  if (raw === null) {
    return { state: "missing" };
  }

  const entry = parseCachedEntry(raw, baseCurrency);
  if (entry === null) {
    removeCache(baseCurrency);
    return { state: "missing" };
  }

  const expiresAt = new Date(entry.expiresAt).getTime();
  if (Number.isNaN(expiresAt)) {
    removeCache(baseCurrency);
    return { state: "missing" };
  }

  if (now.getTime() < expiresAt) {
    return { state: "fresh", entry };
  }
  return { state: "stale", entry };
}

export function writeCache(entry: CachedExchangeRate): void {
  try {
    localStorage.setItem(cacheKey(entry.baseCurrency), JSON.stringify(entry));
  } catch {
    // A full or unavailable localStorage must never break rate loading.
  }
}

export function removeCache(baseCurrency: SupportedCurrency): void {
  try {
    localStorage.removeItem(cacheKey(baseCurrency));
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Parse and fully validate a stored cache entry. Returns null for any data
 * that does not match the requested pair or fails validation — cached data is
 * never trusted directly.
 */
function parseCachedEntry(raw: string, expectedBase: SupportedCurrency): CachedExchangeRate | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) {
    return null;
  }
  const record = parsed as Record<string, unknown>;

  if (
    typeof record.baseCurrency !== "string" ||
    !isSupportedBaseCurrency(record.baseCurrency) ||
    record.baseCurrency !== expectedBase ||
    record.quoteCurrency !== "VND" ||
    record.source !== "Frankfurter" ||
    typeof record.rate !== "string" ||
    typeof record.fetchedAt !== "string" ||
    typeof record.expiresAt !== "string" ||
    !isValidIsoDate(record.rateDate)
  ) {
    return null;
  }

  if (!DECIMAL_STRING_PATTERN.test(record.rate)) {
    return null;
  }
  if (new Decimal(record.rate).lte(0)) {
    return null;
  }

  return {
    baseCurrency: record.baseCurrency,
    quoteCurrency: "VND",
    rate: record.rate,
    rateDate: record.rateDate,
    fetchedAt: record.fetchedAt,
    expiresAt: record.expiresAt,
    source: "Frankfurter",
  };
}
