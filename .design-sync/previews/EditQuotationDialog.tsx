import * as React from "react";
import { EditQuotationDialog } from "import-price-calculator";

const item: any = {
  id: "1",
  productName: "Áo mưa gấp gọn",
  sku: "RAINY-75",
  supplier: "Taobao A",
  notes: "Hàng order 7 ngày",
  currency: "CNY",
  productPrice: "75",
  exchangeRate: "3650",
  weightKg: "0.3",
  shippingPerKg: "30000",
  domesticShipping: "15000",
  serviceFee: "0",
  customsFee: "0",
  packagingFee: "5000",
  otherFee: "0",
  importCost: "273750",
  shippingCost: "24000",
  additionalFees: "5000",
  totalLandedCost: "302750",
  suggestedSellingPrice: "515000",
  actualSellingPrice: "515000",
  profit: "212250",
  profitMargin: "70.1",
  createdAt: "2026-06-20T02:00:00.000Z",
  updatedAt: "2026-06-20T02:00:00.000Z",
};

export const Default = () => <EditQuotationDialog item={item} onClose={() => {}} onSave={() => {}} />;
