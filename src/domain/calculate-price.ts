import { Decimal } from "@/lib/decimal/decimal-config";
import { applyRounding } from "@/lib/decimal/rounding";
import type { CalculatorDecimalInput, CalculatorPricingInput, CalculatorResult } from "@/domain/calculator-types";

export function calculateImportPrice(input: CalculatorDecimalInput, pricing: CalculatorPricingInput): CalculatorResult {
  assertNonNegativeInputs(input);

  const productCost = input.productPrice.mul(input.exchangeRate);
  const shippingCost = input.weightKg.mul(input.shippingPerKg);
  const additionalCosts = input.domesticShipping
    .plus(input.serviceFee)
    .plus(input.customsFee)
    .plus(input.packagingFee)
    .plus(input.otherFee);
  const totalCost = productCost.plus(shippingCost).plus(additionalCosts);

  if (totalCost.lte("0")) {
    throw new Error("Tổng tiền vốn phải lớn hơn 0");
  }

  const exactSellingPrice =
    pricing.mode === "costPercentage"
      ? calculateFromCostPercentage(totalCost, pricing.costPercentage)
      : calculateFromMarkup(totalCost, pricing.markupPercentage);

  if (exactSellingPrice.lte("0")) {
    throw new Error("Giá bán phải lớn hơn 0");
  }

  const roundedSellingPrice = applyRounding(exactSellingPrice, pricing.rounding);
  const profitBeforeRounding = exactSellingPrice.minus(totalCost);
  const profitAfterRounding = roundedSellingPrice.minus(totalCost);
  const profitMargin = profitAfterRounding.div(roundedSellingPrice).mul("100");
  const markupOnCost = profitAfterRounding.div(totalCost).mul("100");

  return {
    productCost,
    shippingCost,
    additionalCosts,
    totalCost,
    exactSellingPrice,
    roundedSellingPrice,
    profitBeforeRounding,
    profitAfterRounding,
    profitMargin,
    markupOnCost,
  };
}

function calculateFromCostPercentage(totalCost: Decimal, costPercentage: Decimal): Decimal {
  if (costPercentage.lte("0") || costPercentage.gt("100")) {
    throw new Error("Phần trăm phải lớn hơn 0 và không vượt quá 100");
  }
  return totalCost.div(costPercentage.div("100"));
}

function calculateFromMarkup(totalCost: Decimal, markupPercentage: Decimal): Decimal {
  if (markupPercentage.isNegative()) {
    throw new Error("Phần trăm lãi không được âm");
  }
  return totalCost.mul(new Decimal("1").plus(markupPercentage.div("100")));
}

function assertNonNegativeInputs(input: CalculatorDecimalInput): void {
  const values = [
    input.productPrice,
    input.exchangeRate,
    input.weightKg,
    input.shippingPerKg,
    input.domesticShipping,
    input.serviceFee,
    input.customsFee,
    input.packagingFee,
    input.otherFee,
  ];

  if (values.some((value) => value.isNegative())) {
    throw new Error("Giá trị không được âm");
  }
}
