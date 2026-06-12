import { Decimal } from "@/lib/decimal/decimal-config";

/**
 * Format an exact decimal rate string into Vietnamese display form using "."
 * as the thousands separator and "," as the decimal separator. The value is
 * never converted to a JavaScript Number — grouping is applied to the exact
 * Decimal string output.
 *
 * Examples: "3815.42" -> "3.815,42", "3905" -> "3.905", "0.00625" -> "0,00625".
 */
export function formatExchangeRate(rate: string): string {
  if (rate.length === 0) {
    return "";
  }
  // Normalize through Decimal to drop trailing zeros / canonicalize the form,
  // then split on the plain decimal point.
  const plain = new Decimal(rate).toFixed();
  const [integerPart, decimalPart] = plain.split(".");
  const grouped = groupIntegerDigits(integerPart ?? "0");
  if (decimalPart === undefined || decimalPart.length === 0) {
    return grouped;
  }
  return `${grouped},${decimalPart}`;
}

function groupIntegerDigits(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/gu, ".");
}

/**
 * Convert a `YYYY-MM-DD` string into `DD/MM/YYYY` without touching the native
 * Date object, so the displayed day can never shift due to a timezone offset.
 */
export function formatIsoDateToVietnamese(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(isoDate);
  if (match === null) {
    return isoDate;
  }
  const [, year, month, day] = match;
  return `${day ?? ""}/${month ?? ""}/${year ?? ""}`;
}
