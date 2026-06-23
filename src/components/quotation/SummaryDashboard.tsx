import { useMemo } from "react";
import type { QuotationItem } from "@/domain/quotation-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import { formatDecimal } from "@/lib/decimal/format-decimal";
import { formatVND } from "@/lib/decimal/format-vnd";

export function SummaryDashboard({ items }: { items: QuotationItem[] }) {
  const totals = useMemo(() => computeTotals(items), [items]);

  return (
    <section className="dashboard">
      <DashboardTile label="Tổng sản phẩm" value={String(totals.count)} accent="primary" />
      <DashboardTile label="Tổng tiền vốn" value={formatVND(totals.totalCost)} accent="neutral" />
      <DashboardTile label="Doanh thu dự kiến" value={formatVND(totals.totalRevenue)} accent="neutral" />
      <DashboardTile label="Tổng lợi nhuận" value={formatVND(totals.totalProfit)} accent={totals.totalProfit.gte(0) ? "success" : "danger"} />
      <DashboardTile label="Biên LN trung bình" value={`${formatDecimal(totals.averageMargin, 2)}%`} accent="info" />
    </section>
  );
}

function DashboardTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "primary" | "neutral" | "success" | "danger" | "info";
}) {
  return (
    <div className={`dashboard-tile dashboard-tile-${accent}`}>
      <span className="dashboard-tile-label">{label}</span>
      <strong className="dashboard-tile-value">{value}</strong>
    </div>
  );
}

type Totals = {
  count: number;
  totalCost: Decimal;
  totalRevenue: Decimal;
  totalProfit: Decimal;
  averageMargin: Decimal;
};

function computeTotals(items: QuotationItem[]): Totals {
  if (items.length === 0) {
    const zero = new Decimal(0);
    return { count: 0, totalCost: zero, totalRevenue: zero, totalProfit: zero, averageMargin: zero };
  }
  let totalCost = new Decimal(0);
  let totalRevenue = new Decimal(0);
  let totalProfit = new Decimal(0);
  let marginSum = new Decimal(0);
  let marginCount = 0;
  for (const item of items) {
    totalCost = totalCost.plus(safeDecimal(item.totalLandedCost));
    totalRevenue = totalRevenue.plus(safeDecimal(item.actualSellingPrice));
    totalProfit = totalProfit.plus(safeDecimal(item.profit));
    const margin = safeDecimal(item.profitMargin);
    if (margin.isFinite()) {
      marginSum = marginSum.plus(margin);
      marginCount += 1;
    }
  }
  const averageMargin = marginCount === 0 ? new Decimal(0) : marginSum.div(marginCount);
  return { count: items.length, totalCost, totalRevenue, totalProfit, averageMargin };
}

function safeDecimal(value: string): Decimal {
  try {
    return new Decimal(value);
  } catch {
    return new Decimal(0);
  }
}
