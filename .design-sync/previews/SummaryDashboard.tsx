import * as React from "react";
import { SummaryDashboard } from "import-price-calculator";

const mk = (over: any): any => ({
  id: "0",
  productName: "Sản phẩm",
  currency: "CNY",
  totalLandedCost: "0",
  actualSellingPrice: "0",
  profit: "0",
  profitMargin: "0",
  ...over,
});

const rows: any[] = [
  mk({ id: "1", totalLandedCost: "302750", actualSellingPrice: "515000", profit: "212250", profitMargin: "70.1" }),
  mk({ id: "2", totalLandedCost: "167000", actualSellingPrice: "269000", profit: "102000", profitMargin: "61.1" }),
  mk({ id: "3", totalLandedCost: "552000", actualSellingPrice: "850000", profit: "298000", profitMargin: "53.9" }),
];

export const Populated = () => <SummaryDashboard items={rows} />;

export const EmptyState = () => <SummaryDashboard items={[]} />;
