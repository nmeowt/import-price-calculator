import { useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/quotation/ConfirmDialog";
import { EditQuotationDialog } from "@/components/quotation/EditQuotationDialog";
import { QuotationTable, type SortDirection, type SortKey } from "@/components/quotation/QuotationTable";
import { SummaryDashboard } from "@/components/quotation/SummaryDashboard";
import type { QuotationDraft, QuotationItem } from "@/domain/quotation-types";
import { useQuotationsContext } from "@/hooks/quotations-context";
import { Decimal } from "@/lib/decimal/decimal-config";
import {
  downloadExcelTemplate,
  exportQuotationsToFile,
  parseExcelFile,
  type ImportError,
} from "@/services/excel/quotation-excel";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type ConfirmTarget =
  | { kind: "single"; item: QuotationItem }
  | { kind: "bulk"; ids: string[] }
  | null;

type ImportFeedback = { added: number; errors: ImportError[] } | null;

export function QuotationPage() {
  const { items, update, remove, removeMany, duplicate, addMany } = useQuotationsContext();
  const [search, setSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<QuotationItem | null>(null);
  const [confirm, setConfirm] = useState<ConfirmTarget>(null);
  const [importFeedback, setImportFeedback] = useState<ImportFeedback>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const suppliers = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.supplier.trim().length > 0) {
        set.add(item.supplier.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [items]);

  const filtered = useMemo(() => filterItems(items, { search, supplier: supplierFilter, dateFrom, dateTo }), [
    items,
    search,
    supplierFilter,
    dateFrom,
    dateTo,
  ]);

  const sorted = useMemo(() => sortItems(filtered, sortKey, sortDirection), [filtered, sortKey, sortDirection]);

  function handleSortChange(nextKey: SortKey) {
    if (nextKey === sortKey) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === "productName" || nextKey === "sku" || nextKey === "supplier" ? "asc" : "desc");
    }
    setPage(1);
  }

  function handleExport() {
    if (items.length === 0) {
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    exportQuotationsToFile(items, `bang-bao-gia-${stamp}.xlsx`);
  }

  async function handleImport(file: File) {
    const result = await parseExcelFile(file);
    if (result.drafts.length > 0) {
      addMany(result.drafts);
    }
    setImportFeedback({ added: result.drafts.length, errors: result.errors });
  }

  function handleEditSave(patch: Partial<QuotationDraft>) {
    if (editing === null) {
      return;
    }
    update(editing.id, patch);
  }

  function handleConfirm() {
    if (confirm === null) {
      return;
    }
    if (confirm.kind === "single") {
      remove(confirm.item.id);
      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(confirm.item.id);
        return next;
      });
    } else {
      removeMany(confirm.ids);
      setSelectedIds(new Set());
    }
    setConfirm(null);
  }

  function handleClearFilters() {
    setSearch("");
    setSupplierFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file === undefined) {
      return;
    }
    void handleImport(file).finally(() => {
      if (fileInputRef.current !== null) {
        fileInputRef.current.value = "";
      }
    });
  }

  const selectedCount = selectedIds.size;

  return (
    <div className="quotation-page">
      <SummaryDashboard items={items} />

      <section className="quotation-toolbar">
        <div className="toolbar-row toolbar-row-filters">
          <label className="toolbar-field">
            <span>Tìm kiếm</span>
            <input
              className="plain-input"
              type="search"
              placeholder="Tên sản phẩm, SKU, nhà cung cấp..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="toolbar-field">
            <span>Nhà cung cấp</span>
            <select
              className="plain-input select-input"
              value={supplierFilter}
              onChange={(event) => {
                setSupplierFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả</option>
              {suppliers.map((supplier) => (
                <option key={supplier} value={supplier}>
                  {supplier}
                </option>
              ))}
            </select>
          </label>
          <label className="toolbar-field">
            <span>Từ ngày</span>
            <input
              className="plain-input"
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="toolbar-field">
            <span>Đến ngày</span>
            <input
              className="plain-input"
              type="date"
              value={dateTo}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <button className="ghost-button" type="button" onClick={handleClearFilters}>
            Xoá lọc
          </button>
        </div>

        <div className="toolbar-row toolbar-row-actions">
          <div className="toolbar-actions-left">
            <button
              className="danger-button"
              type="button"
              disabled={selectedCount === 0}
              onClick={() => setConfirm({ kind: "bulk", ids: Array.from(selectedIds) })}
            >
              Xoá đã chọn ({selectedCount})
            </button>
            <label className="toolbar-field toolbar-field-inline">
              <span>Hiển thị</span>
              <select
                className="plain-input select-input"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number.parseInt(event.target.value, 10));
                  setPage(1);
                }}
              >
                {PAGE_SIZE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}/trang
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="toolbar-actions-right">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <button className="ghost-button" type="button" onClick={() => downloadExcelTemplate()}>
              Tải mẫu nhập
            </button>
            <button className="secondary-button" type="button" onClick={() => fileInputRef.current?.click()}>
              Nhập từ Excel
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={items.length === 0}
              onClick={handleExport}
            >
              Xuất Excel (.xlsx)
            </button>
          </div>
        </div>

        {importFeedback !== null ? (
          <div className={`import-feedback ${importFeedback.errors.length > 0 ? "import-feedback-warning" : "import-feedback-success"}`}>
            <p>
              Đã nhập {importFeedback.added} sản phẩm.
              {importFeedback.errors.length > 0
                ? ` Có ${String(importFeedback.errors.length)} dòng lỗi.`
                : ""}
            </p>
            {importFeedback.errors.length > 0 ? (
              <ul className="import-error-list">
                {importFeedback.errors.slice(0, 10).map((error) => (
                  <li key={`${String(error.row)}-${error.message}`}>
                    Dòng {error.row}: {error.message}
                  </li>
                ))}
                {importFeedback.errors.length > 10 ? <li>...và {importFeedback.errors.length - 10} lỗi khác.</li> : null}
              </ul>
            ) : null}
            <button className="ghost-button" type="button" onClick={() => setImportFeedback(null)}>
              Đóng
            </button>
          </div>
        ) : null}
      </section>

      <QuotationTable
        items={sorted}
        page={page}
        pageSize={pageSize}
        sortKey={sortKey}
        sortDirection={sortDirection}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onSortChange={handleSortChange}
        onEdit={(item) => setEditing(item)}
        onDelete={(item) => setConfirm({ kind: "single", item })}
        onDuplicate={(item) => duplicate(item.id)}
        onPageChange={setPage}
      />

      {editing === null ? null : (
        <EditQuotationDialog item={editing} onClose={() => setEditing(null)} onSave={handleEditSave} />
      )}

      <ConfirmDialog
        open={confirm !== null}
        title="Xác nhận xoá"
        message={
          confirm === null
            ? null
            : confirm.kind === "single"
              ? `Xoá sản phẩm "${confirm.item.productName}"? Hành động này không thể hoàn tác.`
              : `Xoá ${String(confirm.ids.length)} sản phẩm đã chọn? Hành động này không thể hoàn tác.`
        }
        confirmLabel="Xoá"
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

function filterItems(
  items: QuotationItem[],
  filters: { search: string; supplier: string; dateFrom: string; dateTo: string },
): QuotationItem[] {
  const normalizedSearch = filters.search.trim().toLowerCase();
  const supplier = filters.supplier.trim();
  const fromTimestamp = filters.dateFrom.length > 0 ? Date.parse(`${filters.dateFrom}T00:00:00`) : null;
  const toTimestamp = filters.dateTo.length > 0 ? Date.parse(`${filters.dateTo}T23:59:59`) : null;

  return items.filter((item) => {
    if (normalizedSearch.length > 0) {
      const haystack = `${item.productName}\n${item.sku}\n${item.supplier}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }
    if (supplier.length > 0 && item.supplier !== supplier) {
      return false;
    }
    if (fromTimestamp !== null || toTimestamp !== null) {
      const created = Date.parse(item.createdAt);
      if (Number.isNaN(created)) {
        return false;
      }
      if (fromTimestamp !== null && created < fromTimestamp) {
        return false;
      }
      if (toTimestamp !== null && created > toTimestamp) {
        return false;
      }
    }
    return true;
  });
}

function sortItems(items: QuotationItem[], key: SortKey, direction: SortDirection): QuotationItem[] {
  const multiplier = direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => multiplier * compareItems(a, b, key));
}

function compareItems(a: QuotationItem, b: QuotationItem, key: SortKey): number {
  switch (key) {
    case "productName":
    case "sku":
    case "supplier":
      return a[key].localeCompare(b[key], "vi");
    case "createdAt":
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    case "totalLandedCost":
    case "suggestedSellingPrice":
    case "actualSellingPrice":
    case "profit":
    case "profitMargin": {
      const left = safeDecimal(a[key]);
      const right = safeDecimal(b[key]);
      if (left.lt(right)) return -1;
      if (left.gt(right)) return 1;
      return 0;
    }
  }
}

function safeDecimal(value: string): Decimal {
  try {
    return new Decimal(value || "0");
  } catch {
    return new Decimal(0);
  }
}
