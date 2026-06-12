import { Decimal } from "@/lib/decimal/decimal-config";

export function formatVND(value: Decimal): string {
  const integerString = value.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0);
  const integerValue = BigInt(integerString);

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(integerValue);
}
