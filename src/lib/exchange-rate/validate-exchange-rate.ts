import { ExchangeRateError } from "@/domain/exchange-rate-types";
import type { SupportedCurrency } from "@/domain/currencies";
import { Decimal } from "@/lib/decimal/decimal-config";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;
const DECIMAL_TOKEN_PATTERN = /^\d+(?:\.\d+)?$/u;

export type ValidatedFrankfurterRate = {
  rate: string;
  rateDate: string;
};

/**
 * Extract the exact textual form of a value parsed by lossless-json without
 * ever routing it through a JavaScript Number. Returns null when the value is
 * not a plain non-negative decimal token.
 */
export function getLosslessNumberString(value: unknown): string | null {
  if (typeof value === "object" && value !== null && "toString" in value && typeof value.toString === "function") {
    const text = (value as { toString(): string }).toString();
    if (DECIMAL_TOKEN_PATTERN.test(text)) {
      return text;
    }
  }
  if (typeof value === "string" && DECIMAL_TOKEN_PATTERN.test(value)) {
    return value;
  }
  return null;
}

/**
 * Validate that an ISO date string is a real `YYYY-MM-DD` calendar date.
 * The value is round-tripped through Date and compared back as a string, so
 * impossible dates like `2026-02-31` are rejected without any Number parsing.
 */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const reconstructed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(reconstructed.getTime())) {
    return false;
  }
  return reconstructed.toISOString().slice(0, 10) === value;
}

/**
 * Runtime validation of a Frankfurter v2 single-pair response. The payload is
 * the lossless-json parsed body — its numeric `rate` is still a LosslessNumber
 * token, so the exact textual value reaches Decimal without precision loss.
 */
export function validateFrankfurterResponse(payload: unknown, expectedBase: SupportedCurrency): ValidatedFrankfurterRate {
  if (typeof payload !== "object" || payload === null) {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }

  const record = payload as Record<string, unknown>;

  if (!isValidIsoDate(record.date)) {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }
  if (record.base !== expectedBase) {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }
  if (record.quote !== "VND") {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }
  if (!("rate" in record)) {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }

  const normalizedRate = getLosslessNumberString(record.rate);
  if (normalizedRate === null) {
    throw new ExchangeRateError("INVALID_PROVIDER_RATE");
  }

  const decimalRate = new Decimal(normalizedRate);
  if (!decimalRate.isFinite() || decimalRate.lte(0)) {
    throw new ExchangeRateError("INVALID_PROVIDER_RATE");
  }

  return {
    // toFixed() with no argument preserves the Decimal's exact value without
    // adding or trimming significant digits, yielding a normalized string.
    rate: decimalRate.toFixed(),
    rateDate: record.date,
  };
}
