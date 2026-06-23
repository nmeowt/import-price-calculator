import { useMemo } from "react";
import type { QuotationItem } from "@/domain/quotation-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import { formatDecimal } from "@/lib/decimal/format-decimal";
import { formatVND } from "@/lib/decimal/format-vnd";

export type SortKey =
  | "createdAt"
  | "productName"
  | "sku"
  | "supplier"
  | "totalLandedCost"
  | "suggestedSellingPrice"
  | "actualSellingPrice"
  | "profit"
  | "profitMargin";

export type SortDirection = "asc" | "desc";

type ColumnDefinition = {
  key: SortKey | "select" | "actions" | "importCost" | "shippingCost" | "additionalFees" | "currency" | "notes";
  label: string;
  sortKey?: SortKey;
  align?: "left" | "right" | "center";
  className?: string;
};

const COLUMNS: ColumnDefinition[] = [
  { key: "select", label: "" },
  { key: "productName", label: "Sản phẩm", sortKey: "productName", align: "left" },
  { key: "sku", label: "SKU", sortKey: "sku", align: "left" },
  { key: "supplier", label: "Nhà cung cấp", sortKey: "supplier", align: "left" },
  { key: "importCost", label: "Tiền hàng", align: "right" },
  { key: "shippingCost", label: "Vận chuyển", align: "right" },
  { key: "additionalFees", label: "Phí khác", align: "right" },
  { key: "totalLandedCost", label: "Tổng vốn", sortKey: "totalLandedCost", align: "right" },
  { key: "suggestedSellingPrice", label: "Giá đề xuất", sortKey: "suggestedSellingPrice", align: "right" },
  { key: "actualSellingPrice", label: "Giá thực tế", sortKey: "actualSellingPrice", align: "right" },
  { key: "profit", label: "Lợi nhuận", sortKey: "profit", align: "right" },
  { key: "profitMargin", label: "Biên LN", sortKey: "profitMargin", align: "right" },
  { key: "notes", label: "Ghi chú", align: "left" },
  { key: "createdAt", label: "Ngày tạo", sortKey: "createdAt", align: "left" },
  { key: "actions", label: "" },
];

export function QuotationTable({
  items,
  page,
  pageSize,
  sortKey,
  sortDirection,
  selectedIds,
  onSelectionChange,
  onSortChange,
  onEdit,
  onDelete,
  onDuplicate,
  onPageChange,
}: {
  items: QuotationItem[];
  page: number;
  pageSize: number;
  sortKey: SortKey;
  sortDirection: SortDirection;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  onSortChange: (key: SortKey) => void;
  onEdit: (item: QuotationItem) => void;
  onDelete: (item: QuotationItem) => void;
  onDuplicate: (item: QuotationItem) => void;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visible = items.slice(startIndex, startIndex + pageSize);

  const allVisibleSelected = visible.length > 0 && visible.every((item) => selectedIds.has(item.id));

  function toggleAll() {
    const nextSelected = new Set(selectedIds);
    if (allVisibleSelected) {
      visible.forEach((item) => nextSelected.delete(item.id));
    } else {
      visible.forEach((item) => nextSelected.add(item.id));
    }
    onSelectionChange(nextSelected);
  }

  function toggleOne(id: string) {
    const nextSelected = new Set(selectedIds);
    if (nextSelected.has(id)) {
      nextSelected.delete(id);
    } else {
      nextSelected.add(id);
    }
    onSelectionChange(nextSelected);
  }

  return (
    <div className="quotation-table-wrapper">
      <div className="quotation-table-scroll">
        <table className="quotation-table">
          <thead>
            <tr>
              {COLUMNS.map((column) => {
                const columnSortKey = column.sortKey;
                return (
                  <th
                    key={column.key}
                    className={[
                      column.align === "right" ? "cell-right" : column.align === "center" ? "cell-center" : "cell-left",
                      column.key === "actions" ? "cell-actions" : "",
                      column.key === "select" ? "cell-select" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    scope="col"
                    aria-sort={columnSortKey === sortKey ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}
                  >
                    {column.key === "select" ? (
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả trang này"
                        checked={allVisibleSelected}
                        onChange={toggleAll}
                      />
                    ) : columnSortKey !== undefined ? (
                      <SortableHeader
                        label={column.label}
                        active={columnSortKey === sortKey}
                        direction={sortDirection}
                        onClick={() => onSortChange(columnSortKey)}
                      />
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td className="empty-cell" colSpan={COLUMNS.length}>
                  Chưa có sản phẩm nào trong bảng báo giá.
                </td>
              </tr>
            ) : (
              visible.map((item) => (
                <TableRow
                  key={item.id}
                  item={item}
                  selected={selectedIds.has(item.id)}
                  onToggleSelect={() => toggleOne(item.id)}
                  onEdit={() => onEdit(item)}
                  onDelete={() => onDelete(item)}
                  onDuplicate={() => onDuplicate(item)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={items.length}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </div>
  );
}

function SortableHeader({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
}) {
  return (
    <button className="th-button" type="button" onClick={onClick}>
      <span>{label}</span>
      <span className="sort-indicator" aria-hidden="true">
        {active ? (direction === "asc" ? "↑" : "↓") : "↕"}
      </span>
    </button>
  );
}

function TableRow({
  item,
  selected,
  onToggleSelect,
  onEdit,
  onDelete,
  onDuplicate,
}: {
  item: QuotationItem;
  selected: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const profit = useMemo(() => safeDecimal(item.profit), [item.profit]);
  const margin = useMemo(() => safeDecimal(item.profitMargin), [item.profitMargin]);

  return (
    <tr className={selected ? "row-selected" : undefined}>
      <td className="cell-select">
        <input type="checkbox" aria-label={`Chọn ${item.productName}`} checked={selected} onChange={onToggleSelect} />
      </td>
      <td className="cell-left">
        <div className="cell-product-name">{item.productName}</div>
        <div className="cell-product-meta">{item.currency}</div>
      </td>
      <td className="cell-left">{item.sku || "—"}</td>
      <td className="cell-left">{item.supplier || "—"}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.importCost))}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.shippingCost))}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.additionalFees))}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.totalLandedCost))}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.suggestedSellingPrice))}</td>
      <td className="cell-right">{formatVND(safeDecimal(item.actualSellingPrice))}</td>
      <td className={`cell-right ${profit.gte(0) ? "positive-value" : "negative-value"}`}>{formatVND(profit)}</td>
      <td className={`cell-right ${margin.gte(0) ? "positive-value" : "negative-value"}`}>{formatDecimal(margin, 2)}%</td>
      <td className="cell-left cell-notes" title={item.notes}>
        {item.notes || "—"}
      </td>
      <td className="cell-left">{formatDate(item.createdAt)}</td>
      <td className="cell-actions">
        <div className="row-actions">
          <button className="row-action" type="button" onClick={onEdit} aria-label={`Sửa ${item.productName}`}>
            Sửa
          </button>
          <button className="row-action" type="button" onClick={onDuplicate} aria-label={`Nhân bản ${item.productName}`}>
            Sao chép
          </button>
          <button className="row-action row-action-danger" type="button" onClick={onDelete} aria-label={`Xoá ${item.productName}`}>
            Xoá
          </button>
        </div>
      </td>
    </tr>
  );
}

function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems === 0) {
    return null;
  }
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return (
    <nav className="pagination" aria-label="Phân trang">
      <span className="pagination-info">
        {start}–{end} / {totalItems}
      </span>
      <div className="pagination-controls">
        <button className="ghost-button" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          ← Trước
        </button>
        <span className="pagination-page" aria-current="page">
          Trang {page} / {totalPages}
        </span>
        <button className="ghost-button" type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Sau →
        </button>
      </div>
    </nav>
  );
}

function safeDecimal(value: string): Decimal {
  try {
    return new Decimal(value || "0");
  } catch {
    return new Decimal(0);
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("vi-VN");
  } catch {
    return iso;
  }
}
