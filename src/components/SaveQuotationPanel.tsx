import { useEffect, useState } from "react";
import type { CalculatorPricingInput } from "@/domain/calculator-types";
import type { SupportedCurrency } from "@/domain/currencies";
import type { QuotationDraft } from "@/domain/quotation-types";
import { useQuotationsContext } from "@/hooks/quotations-context";
import { Decimal } from "@/lib/decimal/decimal-config";
import { deriveQuotation } from "@/domain/quotation-calculate";

type SaveContext = {
  productName: string;
  currency: SupportedCurrency;
  productPrice: Decimal;
  exchangeRate: Decimal;
  weightKg: Decimal;
  shippingPerKg: Decimal;
  domesticShipping: Decimal;
  serviceFee: Decimal;
  customsFee: Decimal;
  packagingFee: Decimal;
  otherFee: Decimal;
  pricing: CalculatorPricingInput;
};

export function SaveQuotationPanel({ context, disabled }: { context: SaveContext | null; disabled?: boolean }) {
  const { add } = useQuotationsContext();
  const [sku, setSku] = useState("");
  const [supplier, setSupplier] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  useEffect(() => {
    if (status === "idle") {
      return;
    }
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const isReady = context !== null && disabled !== true;

  function handleSave() {
    if (context === null) {
      return;
    }
    try {
      const derived = deriveQuotation(context);
      const draft: QuotationDraft = {
        productName: context.productName.trim().length > 0 ? context.productName.trim() : "Sản phẩm không tên",
        sku: sku.trim(),
        supplier: supplier.trim(),
        notes: notes.trim(),
        currency: context.currency,
        productPrice: context.productPrice.toFixed(),
        exchangeRate: context.exchangeRate.toFixed(),
        weightKg: context.weightKg.toFixed(),
        shippingPerKg: context.shippingPerKg.toFixed(),
        domesticShipping: context.domesticShipping.toFixed(),
        serviceFee: context.serviceFee.toFixed(),
        customsFee: context.customsFee.toFixed(),
        packagingFee: context.packagingFee.toFixed(),
        otherFee: context.otherFee.toFixed(),
        importCost: derived.importCost.toFixed(),
        shippingCost: derived.shippingCost.toFixed(),
        additionalFees: derived.additionalFees.toFixed(),
        totalLandedCost: derived.totalLandedCost.toFixed(),
        suggestedSellingPrice: derived.suggestedSellingPrice.toFixed(),
        actualSellingPrice: derived.actualSellingPrice.toFixed(),
        profit: derived.profit.toFixed(),
        profitMargin: derived.profitMargin.toFixed(),
      };
      add(draft);
      setSku("");
      setSupplier("");
      setNotes("");
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="save-panel">
      <header className="save-panel-header">
        <div>
          <h3>Lưu vào bảng báo giá</h3>
          <p>Bổ sung SKU, nhà cung cấp, ghi chú và lưu để quản lý hàng loạt sản phẩm.</p>
        </div>
      </header>
      <div className="save-panel-grid">
        <label className="save-field">
          <span>SKU / Mã sản phẩm</span>
          <input className="plain-input" type="text" value={sku} onChange={(event) => setSku(event.target.value)} placeholder="VD: RAINY-75" />
        </label>
        <label className="save-field">
          <span>Nhà cung cấp</span>
          <input className="plain-input" type="text" value={supplier} onChange={(event) => setSupplier(event.target.value)} placeholder="VD: Taobao A" />
        </label>
        <label className="save-field save-field-wide">
          <span>Ghi chú</span>
          <textarea className="plain-input" value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} placeholder="Tùy chọn" />
        </label>
      </div>
      <div className="save-panel-actions">
        <button className="primary-button" type="button" disabled={!isReady} onClick={handleSave}>
          Lưu vào bảng báo giá
        </button>
        {status === "saved" ? <span className="save-toast save-toast-success">Đã lưu sản phẩm vào bảng báo giá.</span> : null}
        {status === "error" ? <span className="save-toast save-toast-error">Không thể lưu, vui lòng kiểm tra dữ liệu.</span> : null}
      </div>
    </section>
  );
}
