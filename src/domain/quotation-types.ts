import type { SupportedCurrency } from "@/domain/currencies";

export type StoredDecimal = string;

export type QuotationItem = {
  id: string;
  productName: string;
  sku: string;
  supplier: string;
  notes: string;
  currency: SupportedCurrency;
  productPrice: StoredDecimal;
  exchangeRate: StoredDecimal;
  weightKg: StoredDecimal;
  shippingPerKg: StoredDecimal;
  domesticShipping: StoredDecimal;
  serviceFee: StoredDecimal;
  customsFee: StoredDecimal;
  packagingFee: StoredDecimal;
  otherFee: StoredDecimal;
  importCost: StoredDecimal;
  shippingCost: StoredDecimal;
  additionalFees: StoredDecimal;
  totalLandedCost: StoredDecimal;
  suggestedSellingPrice: StoredDecimal;
  actualSellingPrice: StoredDecimal;
  profit: StoredDecimal;
  profitMargin: StoredDecimal;
  createdAt: string;
  updatedAt: string;
};

export type QuotationDraft = Omit<QuotationItem, "id" | "createdAt" | "updatedAt">;
