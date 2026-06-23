import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { deriveQuotation } from "@/domain/quotation-calculate";
import type { QuotationItem } from "@/domain/quotation-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import {
  exportQuotationsToWorkbook,
  parseExcelFile,
} from "@/services/excel/quotation-excel";

const rainy75 = {
  productPrice: new Decimal("399"),
  exchangeRate: new Decimal("3905"),
  weightKg: new Decimal("2.5"),
  shippingPerKg: new Decimal("35000"),
  domesticShipping: new Decimal("0"),
  serviceFee: new Decimal("0"),
  customsFee: new Decimal("0"),
  packagingFee: new Decimal("0"),
  otherFee: new Decimal("0"),
  pricing: {
    mode: "costPercentage" as const,
    costPercentage: new Decimal("70"),
    rounding: { type: "none" as const },
  },
};

describe("deriveQuotation", () => {
  it("derives landed cost, suggested price, profit and margin", () => {
    const derived = deriveQuotation(rainy75);

    expect(derived.importCost.equals("1558095")).toBe(true);
    expect(derived.shippingCost.equals("87500")).toBe(true);
    expect(derived.totalLandedCost.equals("1645595")).toBe(true);
    // No override → actual selling price falls back to the (rounded) suggested price.
    expect(derived.actualSellingPrice.equals(derived.suggestedSellingPrice)).toBe(true);
    expect(derived.profit.equals(derived.actualSellingPrice.minus(derived.totalLandedCost))).toBe(true);
  });

  it("recomputes profit and margin from an actual-selling-price override", () => {
    const derived = deriveQuotation({
      ...rainy75,
      actualSellingPriceOverride: new Decimal("2000000"),
    });

    expect(derived.actualSellingPrice.equals("2000000")).toBe(true);
    expect(derived.profit.equals("354405")).toBe(true);
    // margin = profit / actual * 100
    expect(derived.profitMargin.toDecimalPlaces(4).equals(new Decimal("354405").div("2000000").mul("100").toDecimalPlaces(4))).toBe(true);
  });

  it("yields a zero margin when the actual selling price is zero", () => {
    const derived = deriveQuotation({
      ...rainy75,
      actualSellingPriceOverride: new Decimal("0"),
    });
    expect(derived.profitMargin.isZero()).toBe(true);
    expect(derived.profit.equals(derived.totalLandedCost.negated())).toBe(true);
  });
});

describe("Excel export / import round-trip", () => {
  function makeItem(overrides: Partial<QuotationItem> = {}): QuotationItem {
    const derived = deriveQuotation(rainy75);
    return {
      id: "test-1",
      productName: "Bàn phím Rainy75",
      sku: "RAINY-75",
      supplier: "Taobao",
      notes: "Ghi chú mẫu",
      currency: "CNY",
      productPrice: rainy75.productPrice.toFixed(),
      exchangeRate: rainy75.exchangeRate.toFixed(),
      weightKg: rainy75.weightKg.toFixed(),
      shippingPerKg: rainy75.shippingPerKg.toFixed(),
      domesticShipping: "0",
      serviceFee: "0",
      customsFee: "0",
      packagingFee: "0",
      otherFee: "0",
      importCost: derived.importCost.toFixed(),
      shippingCost: derived.shippingCost.toFixed(),
      additionalFees: derived.additionalFees.toFixed(),
      totalLandedCost: derived.totalLandedCost.toFixed(),
      suggestedSellingPrice: derived.suggestedSellingPrice.toFixed(),
      actualSellingPrice: derived.actualSellingPrice.toFixed(),
      profit: derived.profit.toFixed(),
      profitMargin: derived.profitMargin.toFixed(),
      createdAt: "2026-06-24T00:00:00.000Z",
      updatedAt: "2026-06-24T00:00:00.000Z",
      ...overrides,
    };
  }

  it("exports a sticky-header sheet with currency formatting applied", () => {
    const workbook = exportQuotationsToWorkbook([makeItem()]);
    const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
    expect(sheet).toBeDefined();
    const cell = (ref: string): XLSX.CellObject | undefined => sheet?.[ref] as XLSX.CellObject | undefined;

    // Header row preserved.
    expect(cell("A1")?.v).toBe("Tên sản phẩm");
    // Freeze pane keeps the header visible while scrolling.
    expect(sheet?.["!freeze"]).toEqual({ xSplit: 0, ySplit: 1 });
    // Total landed cost cell carries a thousands currency format.
    expect(cell(XLSX.utils.encode_cell({ r: 1, c: 16 }))?.z).toBe("#,##0");
  });

  it("re-imports an exported file and recalculates derived values", async () => {
    const workbook = exportQuotationsToWorkbook([makeItem()]);
    const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const file = new File([buffer], "bao-gia.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const result = await parseExcelFile(file);

    expect(result.errors).toHaveLength(0);
    expect(result.drafts).toHaveLength(1);
    const draft = result.drafts[0];
    expect(draft?.productName).toBe("Bàn phím Rainy75");
    expect(draft?.sku).toBe("RAINY-75");
    expect(draft?.currency).toBe("CNY");
    // Derived totals are recomputed on import, not trusted from the file.
    expect(new Decimal(draft?.totalLandedCost ?? "0").equals("1645595")).toBe(true);
  });

  it("skips fully blank rows without raising an error", async () => {
    const aoa = [
      ["Tên sản phẩm", "SKU", "Nhà cung cấp", "Tiền tệ", "Giá gốc", "Tỷ giá", "Khối lượng (kg)", "Cước/kg (VND)"],
      ["", "", "", "", "", "", "", ""],
    ];
    const sheet = XLSX.utils.aoa_to_sheet(aoa);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Sheet1");
    const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const file = new File([buffer], "blank.xlsx");

    const result = await parseExcelFile(file);
    expect(result.drafts).toHaveLength(0);
    expect(result.errors).toHaveLength(0);
  });
});
