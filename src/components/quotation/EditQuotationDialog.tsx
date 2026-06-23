import { useEffect, useState } from "react";
import type { QuotationDraft, QuotationItem } from "@/domain/quotation-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import { deriveQuotation } from "@/domain/quotation-calculate";

type EditableValues = {
  productName: string;
  sku: string;
  supplier: string;
  notes: string;
  productPrice: string;
  exchangeRate: string;
  weightKg: string;
  shippingPerKg: string;
  domesticShipping: string;
  serviceFee: string;
  customsFee: string;
  packagingFee: string;
  otherFee: string;
  actualSellingPrice: string;
};

export function EditQuotationDialog({
  item,
  onClose,
  onSave,
}: {
  item: QuotationItem;
  onClose: () => void;
  onSave: (patch: Partial<QuotationDraft>) => void;
}) {
  const [values, setValues] = useState<EditableValues>(() => toEditable(item));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValues(toEditable(item));
    setError(null);
  }, [item]);

  function update(key: keyof EditableValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSave() {
    try {
      const productPrice = toDecimal(values.productPrice);
      const exchangeRate = toDecimal(values.exchangeRate);
      const weightKg = toDecimal(values.weightKg);
      const shippingPerKg = toDecimal(values.shippingPerKg);
      const domesticShipping = toDecimal(values.domesticShipping);
      const serviceFee = toDecimal(values.serviceFee);
      const customsFee = toDecimal(values.customsFee);
      const packagingFee = toDecimal(values.packagingFee);
      const otherFee = toDecimal(values.otherFee);
      const overrideRaw = values.actualSellingPrice.trim();
      const override = overrideRaw.length > 0 ? toDecimal(overrideRaw) : null;

      const derived = deriveQuotation({
        productPrice,
        exchangeRate,
        weightKg,
        shippingPerKg,
        domesticShipping,
        serviceFee,
        customsFee,
        packagingFee,
        otherFee,
        pricing: {
          mode: "costPercentage",
          costPercentage: new Decimal(70),
          rounding: { type: "nearest", step: new Decimal(1000) },
        },
        ...(override !== null ? { actualSellingPriceOverride: override } : {}),
      });

      const patch: Partial<QuotationDraft> = {
        productName: values.productName.trim().length > 0 ? values.productName.trim() : "Sản phẩm không tên",
        sku: values.sku.trim(),
        supplier: values.supplier.trim(),
        notes: values.notes.trim(),
        productPrice: productPrice.toFixed(),
        exchangeRate: exchangeRate.toFixed(),
        weightKg: weightKg.toFixed(),
        shippingPerKg: shippingPerKg.toFixed(),
        domesticShipping: domesticShipping.toFixed(),
        serviceFee: serviceFee.toFixed(),
        customsFee: customsFee.toFixed(),
        packagingFee: packagingFee.toFixed(),
        otherFee: otherFee.toFixed(),
        importCost: derived.importCost.toFixed(),
        shippingCost: derived.shippingCost.toFixed(),
        additionalFees: derived.additionalFees.toFixed(),
        totalLandedCost: derived.totalLandedCost.toFixed(),
        suggestedSellingPrice: derived.suggestedSellingPrice.toFixed(),
        actualSellingPrice: derived.actualSellingPrice.toFixed(),
        profit: derived.profit.toFixed(),
        profitMargin: derived.profitMargin.toFixed(),
      };
      onSave(patch);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <header className="modal-header">
          <h2>Chỉnh sửa báo giá</h2>
          <button className="icon-button" type="button" aria-label="Đóng" onClick={onClose}>
            ×
          </button>
        </header>
        <div className="modal-body">
          <div className="modal-grid">
            <label className="save-field">
              <span>Tên sản phẩm</span>
              <input className="plain-input" type="text" value={values.productName} onChange={(event) => update("productName", event.target.value)} />
            </label>
            <label className="save-field">
              <span>SKU</span>
              <input className="plain-input" type="text" value={values.sku} onChange={(event) => update("sku", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Nhà cung cấp</span>
              <input className="plain-input" type="text" value={values.supplier} onChange={(event) => update("supplier", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Giá gốc ({item.currency})</span>
              <input className="plain-input" inputMode="decimal" value={values.productPrice} onChange={(event) => update("productPrice", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Tỷ giá</span>
              <input className="plain-input" inputMode="decimal" value={values.exchangeRate} onChange={(event) => update("exchangeRate", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Khối lượng (kg)</span>
              <input className="plain-input" inputMode="decimal" value={values.weightKg} onChange={(event) => update("weightKg", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Cước/kg (VND)</span>
              <input className="plain-input" inputMode="decimal" value={values.shippingPerKg} onChange={(event) => update("shippingPerKg", event.target.value)} />
            </label>
            <label className="save-field">
              <span>VC nội địa</span>
              <input className="plain-input" inputMode="decimal" value={values.domesticShipping} onChange={(event) => update("domesticShipping", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Phí dịch vụ</span>
              <input className="plain-input" inputMode="decimal" value={values.serviceFee} onChange={(event) => update("serviceFee", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Phí hải quan</span>
              <input className="plain-input" inputMode="decimal" value={values.customsFee} onChange={(event) => update("customsFee", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Phí đóng gói</span>
              <input className="plain-input" inputMode="decimal" value={values.packagingFee} onChange={(event) => update("packagingFee", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Chi phí khác</span>
              <input className="plain-input" inputMode="decimal" value={values.otherFee} onChange={(event) => update("otherFee", event.target.value)} />
            </label>
            <label className="save-field">
              <span>Giá bán thực tế (VND)</span>
              <input
                className="plain-input"
                inputMode="decimal"
                value={values.actualSellingPrice}
                onChange={(event) => update("actualSellingPrice", event.target.value)}
                placeholder="Để trống dùng giá đề xuất"
              />
            </label>
            <label className="save-field save-field-wide">
              <span>Ghi chú</span>
              <textarea className="plain-input" value={values.notes} onChange={(event) => update("notes", event.target.value)} rows={2} />
            </label>
          </div>
          {error === null ? null : <p className="modal-error">{error}</p>}
        </div>
        <footer className="modal-footer">
          <button className="ghost-button" type="button" onClick={onClose}>
            Huỷ
          </button>
          <button className="primary-button" type="button" onClick={handleSave}>
            Lưu thay đổi
          </button>
        </footer>
      </div>
    </div>
  );
}

function toEditable(item: QuotationItem): EditableValues {
  return {
    productName: item.productName,
    sku: item.sku,
    supplier: item.supplier,
    notes: item.notes,
    productPrice: item.productPrice,
    exchangeRate: item.exchangeRate,
    weightKg: item.weightKg,
    shippingPerKg: item.shippingPerKg,
    domesticShipping: item.domesticShipping,
    serviceFee: item.serviceFee,
    customsFee: item.customsFee,
    packagingFee: item.packagingFee,
    otherFee: item.otherFee,
    actualSellingPrice: item.actualSellingPrice,
  };
}

function toDecimal(value: string): Decimal {
  const cleaned = value.replace(/\s/gu, "").replace(/\./gu, "").replace(/,/gu, ".");
  if (cleaned.length === 0) {
    return new Decimal(0);
  }
  const decimal = new Decimal(cleaned);
  if (!decimal.isFinite() || decimal.isNegative()) {
    throw new Error("Giá trị không hợp lệ");
  }
  return decimal;
}
