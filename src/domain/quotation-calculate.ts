import { calculateImportPrice } from "@/domain/calculate-price";
import type { CalculatorDecimalInput, CalculatorPricingInput, CalculatorResult } from "@/domain/calculator-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import type { RoundingOption } from "@/lib/decimal/rounding";

export type QuotationCalcInput = {
  productPrice: Decimal;
  exchangeRate: Decimal;
  weightKg: Decimal;
  shippingPerKg: Decimal;
  domesticShipping: Decimal;
  serviceFee: Decimal;
  customsFee: Decimal;
  packagingFee: Decimal;
  otherFee: Decimal;
  pricing: CalculatorPricingInput;
  actualSellingPriceOverride?: Decimal;
};

export type QuotationDerived = {
  importCost: Decimal;
  shippingCost: Decimal;
  additionalFees: Decimal;
  totalLandedCost: Decimal;
  suggestedSellingPrice: Decimal;
  actualSellingPrice: Decimal;
  profit: Decimal;
  profitMargin: Decimal;
  raw: CalculatorResult;
};

export function deriveQuotation(input: QuotationCalcInput): QuotationDerived {
  const decimalInput: CalculatorDecimalInput = {
    productPrice: input.productPrice,
    exchangeRate: input.exchangeRate,
    weightKg: input.weightKg,
    shippingPerKg: input.shippingPerKg,
    domesticShipping: input.domesticShipping,
    serviceFee: input.serviceFee,
    customsFee: input.customsFee,
    packagingFee: input.packagingFee,
    otherFee: input.otherFee,
  };
  const raw = calculateImportPrice(decimalInput, input.pricing);

  const actualSellingPrice = input.actualSellingPriceOverride ?? raw.roundedSellingPrice;
  const profit = actualSellingPrice.minus(raw.totalCost);
  const profitMargin = actualSellingPrice.isZero()
    ? new Decimal(0)
    : profit.div(actualSellingPrice).mul("100");

  return {
    importCost: raw.productCost,
    shippingCost: raw.shippingCost,
    additionalFees: raw.additionalCosts,
    totalLandedCost: raw.totalCost,
    suggestedSellingPrice: raw.roundedSellingPrice,
    actualSellingPrice,
    profit,
    profitMargin,
    raw,
  };
}

export const defaultPricing: CalculatorPricingInput = {
  mode: "costPercentage",
  costPercentage: new Decimal("70"),
  rounding: { type: "nearest", step: new Decimal("1000") } satisfies RoundingOption,
};

export function recomputeFromStored(values: {
  productPrice: Decimal;
  exchangeRate: Decimal;
  weightKg: Decimal;
  shippingPerKg: Decimal;
  domesticShipping: Decimal;
  serviceFee: Decimal;
  customsFee: Decimal;
  packagingFee: Decimal;
  otherFee: Decimal;
  pricing?: CalculatorPricingInput;
  actualSellingPriceOverride?: Decimal;
}): QuotationDerived {
  return deriveQuotation({
    ...values,
    pricing: values.pricing ?? defaultPricing,
    ...(values.actualSellingPriceOverride !== undefined
      ? { actualSellingPriceOverride: values.actualSellingPriceOverride }
      : {}),
  });
}
