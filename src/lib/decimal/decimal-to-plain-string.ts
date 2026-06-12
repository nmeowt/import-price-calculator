import { Decimal } from "@/lib/decimal/decimal-config";

export function decimalToPlainString(value: Decimal, maximumDecimalPlaces = 24): string {
  return value
    .toFixed(maximumDecimalPlaces)
    .replace(/0+$/u, "")
    .replace(/\.$/u, "");
}
