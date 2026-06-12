import { describe, expect, it } from "vitest";
import { calculateImportPrice } from "@/domain/calculate-price";
import { Decimal } from "@/lib/decimal/decimal-config";

describe("calculateImportPrice", () => {
  it("uses Decimal arithmetic exactly", () => {
    expect(new Decimal("0.1").plus("0.2").equals("0.3")).toBe(true);
  });

  it("calculates the Rainy75 example with cost percentage mode", () => {
    const result = calculateImportPrice(
      {
        productPrice: new Decimal("399"),
        exchangeRate: new Decimal("3905"),
        weightKg: new Decimal("2.5"),
        shippingPerKg: new Decimal("35000"),
        domesticShipping: new Decimal("0"),
        serviceFee: new Decimal("0"),
        customsFee: new Decimal("0"),
        packagingFee: new Decimal("0"),
        otherFee: new Decimal("0"),
      },
      {
        mode: "costPercentage",
        costPercentage: new Decimal("70"),
        rounding: { type: "none" },
      },
    );

    expect(result.productCost.equals("1558095")).toBe(true);
    expect(result.shippingCost.equals("87500")).toBe(true);
    expect(result.totalCost.equals("1645595")).toBe(true);
    expect(result.exactSellingPrice.equals("2350850")).toBe(true);
    expect(result.profitBeforeRounding.equals("705255")).toBe(true);
  });

  it("keeps values greater than Number.MAX_SAFE_INTEGER exact", () => {
    const result = calculateImportPrice(
      {
        productPrice: new Decimal("900719925474099312345678"),
        exchangeRate: new Decimal("1"),
        weightKg: new Decimal("0"),
        shippingPerKg: new Decimal("0"),
        domesticShipping: new Decimal("0"),
        serviceFee: new Decimal("0"),
        customsFee: new Decimal("0"),
        packagingFee: new Decimal("0"),
        otherFee: new Decimal("0"),
      },
      {
        mode: "markup",
        markupPercentage: new Decimal("0"),
        rounding: { type: "none" },
      },
    );

    expect(result.totalCost.equals("900719925474099312345678")).toBe(true);
    expect(result.roundedSellingPrice.toFixed()).toBe("900719925474099312345678");
  });

  it("rejects invalid percentages and zero totals", () => {
    const base = {
      productPrice: new Decimal("100"),
      exchangeRate: new Decimal("1"),
      weightKg: new Decimal("0"),
      shippingPerKg: new Decimal("0"),
      domesticShipping: new Decimal("0"),
      serviceFee: new Decimal("0"),
      customsFee: new Decimal("0"),
      packagingFee: new Decimal("0"),
      otherFee: new Decimal("0"),
    };

    expect(() =>
      calculateImportPrice(base, {
        mode: "costPercentage",
        costPercentage: new Decimal("0"),
        rounding: { type: "none" },
      }),
    ).toThrow("Phần trăm phải lớn hơn 0");

    expect(() =>
      calculateImportPrice(base, {
        mode: "costPercentage",
        costPercentage: new Decimal("101"),
        rounding: { type: "none" },
      }),
    ).toThrow("Phần trăm phải lớn hơn 0");

    expect(() =>
      calculateImportPrice(
        { ...base, productPrice: new Decimal("0") },
        {
          mode: "markup",
          markupPercentage: new Decimal("20"),
          rounding: { type: "none" },
        },
      ),
    ).toThrow("Tổng tiền vốn phải lớn hơn 0");
  });
});
