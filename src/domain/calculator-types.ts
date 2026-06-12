import type { Decimal } from "@/lib/decimal/decimal-config";
import type { RoundingOption } from "@/lib/decimal/rounding";

export type CalculationMode = "costPercentage" | "markup";

export type CalculatorDecimalInput = {
  productPrice: Decimal;
  exchangeRate: Decimal;
  weightKg: Decimal;
  shippingPerKg: Decimal;
  domesticShipping: Decimal;
  serviceFee: Decimal;
  customsFee: Decimal;
  packagingFee: Decimal;
  otherFee: Decimal;
};

export type CalculatorPricingInput =
  | {
      mode: "costPercentage";
      costPercentage: Decimal;
      rounding: RoundingOption;
    }
  | {
      mode: "markup";
      markupPercentage: Decimal;
      rounding: RoundingOption;
    };

export type CalculatorResult = {
  productCost: Decimal;
  shippingCost: Decimal;
  additionalCosts: Decimal;
  totalCost: Decimal;
  exactSellingPrice: Decimal;
  roundedSellingPrice: Decimal;
  profitBeforeRounding: Decimal;
  profitAfterRounding: Decimal;
  profitMargin: Decimal;
  markupOnCost: Decimal;
};
