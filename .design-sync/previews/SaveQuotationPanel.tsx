import * as React from "react";
import { SaveQuotationPanel } from "import-price-calculator";

// Calculator output passed to the panel. Money fields are decimal.js instances
// in the real app; the panel only reads them when the user clicks Save, so
// plain numbers render the form faithfully.
const demoContext: any = {
  productName: "Áo mưa gấp gọn",
  currency: "CNY",
  productPrice: 75,
  exchangeRate: 3650,
  weightKg: 0.3,
  shippingPerKg: 30000,
  domesticShipping: 15000,
  serviceFee: 0,
  customsFee: 0,
  packagingFee: 5000,
  otherFee: 0,
  pricing: { mode: "costPercentage", costPercentage: 70, rounding: { type: "nearest", step: 1000 } },
};

export const Ready = () => <SaveQuotationPanel context={demoContext} />;

export const Disabled = () => <SaveQuotationPanel context={null} />;
