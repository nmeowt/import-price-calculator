import { Decimal } from "@/lib/decimal/decimal-config";

export function formatDecimal(value: Decimal, decimalPlaces = 4): string {
  const rounded = value.toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP).toFixed();
  const [integerPart, decimalPart] = rounded.split(".");
  const groupedInteger = groupIntegerString(integerPart ?? "0");
  if (decimalPart === undefined || /^0+$/u.test(decimalPart)) {
    return groupedInteger;
  }
  return `${groupedInteger},${decimalPart.replace(/0+$/u, "")}`;
}

export function formatPlainDecimal(value: Decimal): string {
  return value.toFixed();
}

function groupIntegerString(value: string): string {
  const sign = value.startsWith("-") ? "-" : "";
  const digits = sign.length > 0 ? value.slice(1) : value;
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/gu, ".")}`;
}
