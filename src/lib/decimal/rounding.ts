import { Decimal } from "@/lib/decimal/decimal-config";

export type RoundingOption =
  | { type: "none" }
  | { type: "nearest"; step: Decimal }
  | { type: "up"; step: Decimal };

export function applyRounding(value: Decimal, option: RoundingOption): Decimal {
  if (option.type === "none") {
    return value;
  }
  validateStep(option.step);
  if (option.type === "nearest") {
    return value.toNearest(option.step, Decimal.ROUND_HALF_UP);
  }
  return value.div(option.step).ceil().mul(option.step);
}

export function validateStep(step: Decimal): void {
  if (!step.isFinite() || step.lte("0")) {
    throw new Error("Bước làm tròn phải lớn hơn 0");
  }
}
