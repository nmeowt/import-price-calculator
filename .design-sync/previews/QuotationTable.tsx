import * as React from "react";
import { QuotationTable } from "import-price-calculator";

const mk = (over: any): any => ({
  id: "0",
  productName: "Sản phẩm",
  sku: "",
  supplier: "",
  notes: "",
  currency: "CNY",
  productPrice: "0",
  exchangeRate: "3650",
  weightKg: "0",
  shippingPerKg: "30000",
  domesticShipping: "0",
  serviceFee: "0",
  customsFee: "0",
  packagingFee: "0",
  otherFee: "0",
  importCost: "0",
  shippingCost: "0",
  additionalFees: "0",
  totalLandedCost: "0",
  suggestedSellingPrice: "0",
  actualSellingPrice: "0",
  profit: "0",
  profitMargin: "0",
  createdAt: "2026-06-20T02:00:00.000Z",
  updatedAt: "2026-06-20T02:00:00.000Z",
  ...over,
});

const rows: any[] = [
  mk({ id: "1", productName: "Áo mưa gấp gọn", sku: "RAINY-75", supplier: "Taobao A", notes: "Hàng order 7 ngày", importCost: "273750", shippingCost: "24000", additionalFees: "5000", totalLandedCost: "302750", suggestedSellingPrice: "515000", actualSellingPrice: "515000", profit: "212250", profitMargin: "70.1" }),
  mk({ id: "2", productName: "Đèn ngủ cảm ứng", sku: "LAMP-12", supplier: "1688 B", notes: "", currency: "CNY", importCost: "146000", shippingCost: "18000", additionalFees: "3000", totalLandedCost: "167000", suggestedSellingPrice: "284000", actualSellingPrice: "269000", profit: "102000", profitMargin: "61.1" }),
  mk({ id: "3", productName: "Tai nghe bluetooth", sku: "BT-300", supplier: "Alibaba C", notes: "Bảo hành 6 tháng", currency: "USD", importCost: "508000", shippingCost: "36000", additionalFees: "8000", totalLandedCost: "552000", suggestedSellingPrice: "890000", actualSellingPrice: "850000", profit: "298000", profitMargin: "53.9" }),
];

export const WithRows = () => {
  const [selected, setSelected] = React.useState<Set<string>>(new Set(["1"]));
  const [sortKey, setSortKey] = React.useState("createdAt");
  const [dir, setDir] = React.useState<"asc" | "desc">("desc");
  const [page, setPage] = React.useState(1);
  return (
    <QuotationTable
      items={rows}
      page={page}
      pageSize={10}
      sortKey={sortKey as any}
      sortDirection={dir}
      selectedIds={selected}
      onSelectionChange={setSelected}
      onSortChange={(k: any) => {
        setSortKey(k);
        setDir((d) => (d === "asc" ? "desc" : "asc"));
      }}
      onEdit={() => {}}
      onDelete={() => {}}
      onDuplicate={() => {}}
      onPageChange={setPage}
    />
  );
};

export const Empty = () => (
  <QuotationTable
    items={[]}
    page={1}
    pageSize={10}
    sortKey={"createdAt" as any}
    sortDirection="desc"
    selectedIds={new Set()}
    onSelectionChange={() => {}}
    onSortChange={() => {}}
    onEdit={() => {}}
    onDelete={() => {}}
    onDuplicate={() => {}}
    onPageChange={() => {}}
  />
);
