import { useEffect, useMemo, useRef, useState } from "react";
import { DecimalInput, FormField, MoneyInput, PercentageInput } from "@/components/Field";
import { ExchangeRateSection } from "@/components/ExchangeRateSection";
import { calculateImportPrice } from "@/domain/calculate-price";
import type { CalculationMode, CalculatorDecimalInput, CalculatorPricingInput } from "@/domain/calculator-types";
import { SUPPORTED_BASE_CURRENCIES, type SupportedCurrency } from "@/domain/currencies";
import type { ExchangeRateMode } from "@/domain/exchange-rate-types";
import { useExchangeRate } from "@/hooks/use-exchange-rate";
import { Decimal } from "@/lib/decimal/decimal-config";
import { formatDecimal } from "@/lib/decimal/format-decimal";
import { formatVND } from "@/lib/decimal/format-vnd";
import { parseLocalizedDecimal } from "@/lib/decimal/parse-localized-decimal";
import type { DecimalKind } from "@/lib/decimal/parse-localized-decimal";
import { formatExchangeRate } from "@/lib/exchange-rate/format-exchange-rate";
import type { RoundingOption } from "@/lib/decimal/rounding";

type RoundingChoice = "none" | "nearest1000" | "up1000" | "up5000" | "up10000" | "up50000" | "custom";

const roundingOptions: { value: RoundingChoice; label: string }[] = [
  { value: "none", label: "Không" },
  { value: "nearest1000", label: "Gần nhất 1.000 ₫" },
  { value: "up1000", label: "Lên 1.000 ₫" },
  { value: "up5000", label: "Lên 5.000 ₫" },
  { value: "up10000", label: "Lên 10.000 ₫" },
  { value: "up50000", label: "Lên 50.000 ₫" },
  { value: "custom", label: "Tùy chỉnh" },
];

type CalculatorFormState = {
  productName: string;
  productPrice: string;
  currency: SupportedCurrency;
  exchangeRateMode: ExchangeRateMode;
  exchangeRate: string;
  weightKg: string;
  shippingPerKg: string;
  calculationMode: CalculationMode;
  costPercentage: string;
  markupPercentage: string;
  domesticShipping: string;
  serviceFee: string;
  customsFee: string;
  packagingFee: string;
  otherFee: string;
  roundingChoice: RoundingChoice;
  customRounding: string;
};

const storageKey = "import-price-calculator-state-v1";
const manualExchangeRateStorageKey = "import-price-calculator-manual-exchange-rate-v1";

const sampleState: CalculatorFormState = {
  productName: "Rainy75",
  productPrice: "399",
  currency: "CNY",
  exchangeRateMode: "manual",
  exchangeRate: "3.905",
  weightKg: "2,5",
  shippingPerKg: "35.000",
  calculationMode: "costPercentage",
  costPercentage: "70",
  markupPercentage: "30",
  domesticShipping: "0",
  serviceFee: "0",
  customsFee: "0",
  packagingFee: "0",
  otherFee: "0",
  roundingChoice: "nearest1000",
  customRounding: "1000",
};

const emptyState: CalculatorFormState = {
  productName: "",
  productPrice: "",
  currency: "CNY",
  exchangeRateMode: "manual",
  exchangeRate: "",
  weightKg: "",
  shippingPerKg: "",
  calculationMode: "costPercentage",
  costPercentage: "70",
  markupPercentage: "30",
  domesticShipping: "0",
  serviceFee: "0",
  customsFee: "0",
  packagingFee: "0",
  otherFee: "0",
  roundingChoice: "none",
  customRounding: "1000",
};

export function CalculatorPage() {
  const [form, setForm] = useState<CalculatorFormState>(() => loadFormState());
  const [manuallyOverridden, setManuallyOverridden] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem("import-price-calculator-dark");
    if (stored !== null) {
      return stored === "true";
    }
    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [copyStatus, setCopyStatus] = useState("");
  const [showAdditionalCosts, setShowAdditionalCosts] = useState(() => hasAdditionalCosts(loadFormState()));
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showMobileResult, setShowMobileResult] = useState(false);
  const [usesMobileResultDialog, setUsesMobileResultDialog] = useState(
    () => typeof window.matchMedia === "function" && window.matchMedia("(max-width: 767px)").matches,
  );
  const mobileResultScrollY = useRef(0);

  const rate = useExchangeRate({ currency: form.currency, enabled: form.exchangeRateMode === "automatic" });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("import-price-calculator-dark", darkMode ? "true" : "false");
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    if (!showMobileResult) {
      return;
    }

    const scrollY = mobileResultScrollY.current;
    const previousBodyPosition = document.body.style.position;
    const previousBodyTop = document.body.style.top;
    const previousBodyWidth = document.body.style.width;
    const previousBodyOverflow = document.body.style.overflow;

    document.body.style.position = "fixed";
    document.body.style.top = `-${String(scrollY)}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.position = previousBodyPosition;
      document.body.style.top = previousBodyTop;
      document.body.style.width = previousBodyWidth;
      document.body.style.overflow = previousBodyOverflow;
      window.scrollTo({ top: scrollY });
    };
  }, [showMobileResult]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncMobileResultLayout = () => {
      setUsesMobileResultDialog(mediaQuery.matches);
      if (!mediaQuery.matches) {
        setShowMobileResult(false);
      }
    };

    syncMobileResultLayout();
    mediaQuery.addEventListener("change", syncMobileResultLayout);
    return () => mediaQuery.removeEventListener("change", syncMobileResultLayout);
  }, []);

  useEffect(() => {
    if (form.exchangeRateMode !== "manual") {
      return;
    }
    const parsedManualRate = parseLocalizedDecimal(form.exchangeRate, "exchangeRate");
    if (parsedManualRate.success && parsedManualRate.value.gt("0")) {
      localStorage.setItem(manualExchangeRateStorageKey, parsedManualRate.normalized);
    }
  }, [form.exchangeRate, form.exchangeRateMode]);

  // Apply the freshly loaded reference rate to the calculator unless the user
  // has manually overridden the applied rate.
  useEffect(() => {
    if (form.exchangeRateMode !== "automatic" || manuallyOverridden || rate.marketRate.length === 0) {
      return;
    }
    const display = formatExchangeRate(rate.marketRate);
    setForm((current) => (current.exchangeRate === display ? current : { ...current, exchangeRate: display }));
  }, [form.exchangeRateMode, manuallyOverridden, rate.marketRate]);

  // When automatic loading fails and there is no usable applied rate, fall back
  // to manual entry rather than ever showing zero or an invented rate.
  useEffect(() => {
    if (form.exchangeRateMode !== "automatic" || rate.status !== "error") {
      return;
    }
    const parsedApplied = parseLocalizedDecimal(form.exchangeRate, "exchangeRate");
    const hasUsableRate = parsedApplied.success && parsedApplied.value.gt("0");
    if (!hasUsableRate) {
      const fallback = localStorage.getItem(manualExchangeRateStorageKey);
      setForm((current) => ({
        ...current,
        exchangeRateMode: "manual",
        exchangeRate: fallback ?? current.exchangeRate,
      }));
      setManuallyOverridden(true);
    }
  }, [rate.status, form.exchangeRateMode, form.exchangeRate]);

  const parsed = useMemo(() => parseForm(form), [form]);
  const result = useMemo(() => {
    if (!parsed.success) {
      return null;
    }
    try {
      return calculateImportPrice(parsed.input, parsed.pricing);
    } catch {
      return null;
    }
  }, [parsed]);
  const calculationError = useMemo(() => {
    if (!parsed.success) {
      return null;
    }
    try {
      calculateImportPrice(parsed.input, parsed.pricing);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Không thể tính giá bán";
    }
  }, [parsed]);
  const breakdown = result === null || !parsed.success ? "" : buildBreakdown(form, parsed, result);

  function update<K extends keyof CalculatorFormState>(key: K, value: CalculatorFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setExchangeRateMode(mode: ExchangeRateMode) {
    if (mode === "automatic") {
      setManuallyOverridden(false);
      setForm((current) => ({ ...current, exchangeRateMode: "automatic" }));
      return;
    }
    const fallbackManualRate = localStorage.getItem(manualExchangeRateStorageKey);
    setManuallyOverridden(true);
    setForm((current) => ({
      ...current,
      exchangeRateMode: "manual",
      exchangeRate: current.exchangeRate.length === 0 && fallbackManualRate !== null ? fallbackManualRate : current.exchangeRate,
    }));
  }

  function updateAppliedRate(value: string) {
    if (form.exchangeRateMode === "automatic") {
      setManuallyOverridden(true);
    }
    setForm((current) => ({ ...current, exchangeRate: value }));
  }

  function openMobileResult() {
    mobileResultScrollY.current = window.scrollY;
    setShowMobileResult(true);
  }

  function useMarketRate() {
    if (rate.marketRate.length === 0) {
      return;
    }
    setManuallyOverridden(false);
    setForm((current) => ({ ...current, exchangeRate: formatExchangeRate(rate.marketRate) }));
  }

  function useStaleRate() {
    if (rate.staleRate === null) {
      return;
    }
    setManuallyOverridden(true);
    setForm((current) => ({ ...current, exchangeRate: formatExchangeRate(rate.staleRate?.rate ?? "") }));
  }

  function refreshExchangeRate() {
    void rate.refresh();
  }

  function resetForm() {
    setForm(emptyState);
    setManuallyOverridden(true);
    setShowAdditionalCosts(false);
  }

  return (
    <main className="app-shell">
      <div className="app-container">
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-icon" aria-hidden="true">
              <span>IP</span>
            </div>
            <div>
              <h1>Import Price Calculator</h1>
              <p>Tính tiền vốn, giá bán và lợi nhuận hàng nhập</p>
            </div>
          </div>
          <div className="header-actions">
            <button className="ghost-button destructive-button" type="button" onClick={resetForm}>
              <span aria-hidden="true">↺</span>
              Đặt lại
            </button>
            <button className="icon-text-button" type="button" onClick={() => setDarkMode((current) => !current)}>
              <span aria-hidden="true">{darkMode ? "☼" : "◐"}</span>
              {darkMode ? "Sáng" : "Tối"}
            </button>
          </div>
        </header>

        <div className="calculator-layout">
          <section className="form-column" aria-label="Thông tin tính giá">
            <CalculatorSection title="Thông tin sản phẩm" description="Nhập giá gốc và loại tiền của sản phẩm.">
              <FormField id="product-name" label="Tên sản phẩm" helper="Tùy chọn, dùng khi sao chép kết quả.">
                <input
                  id="product-name"
                  className="plain-input"
                  type="text"
                  value={form.productName}
                  onChange={(event) => update("productName", event.target.value)}
                />
              </FormField>
              <div className="field-grid">
                <MoneyInput
                  id="product-price"
                  label="Giá hàng nước ngoài"
                  value={form.productPrice}
                  error={parsed.errors.productPrice}
                  helper="Có thể nhập 399, 399,5 hoặc 1.299,50."
                  suffix={form.currency}
                  allowDecimal
                  onChange={(value) => update("productPrice", value)}
                />
                <CurrencySelector value={form.currency} onChange={(value) => update("currency", value)} />
              </div>
            </CalculatorSection>

            <CalculatorSection title="Tỷ giá" description="Tải tỷ giá tham chiếu tự động từ Frankfurter hoặc nhập thủ công.">
              <ExchangeRateSection
                mode={form.exchangeRateMode}
                currency={form.currency}
                onModeChange={setExchangeRateMode}
                status={rate.status}
                marketRate={rate.marketRate}
                rateDate={rate.rateDate}
                fetchedAt={rate.fetchedAt}
                cached={rate.cached}
                errorMessage={rate.errorMessage}
                staleRate={rate.staleRate}
                onRefresh={refreshExchangeRate}
                appliedRate={form.exchangeRate}
                appliedRateError={parsed.errors.exchangeRate}
                manuallyOverridden={manuallyOverridden}
                onAppliedRateChange={updateAppliedRate}
                onUseMarketRate={useMarketRate}
                onUseStaleRate={useStaleRate}
              />
            </CalculatorSection>

            <CalculatorSection title="Cân nặng và vận chuyển" description="Tính phí vận chuyển theo kg.">
              <div className="field-grid">
                <DecimalInput
                  id="weight"
                  label="Khối lượng kiện hàng"
                  value={form.weightKg}
                  error={parsed.errors.weightKg}
                  helper="Dùng dấu phẩy hoặc dấu chấm cho số lẻ."
                  suffix="kg"
                  kind="weight"
                  onChange={(value) => update("weightKg", value)}
                />
                <MoneyInput
                  id="shipping"
                  label="Cước vận chuyển mỗi kg"
                  value={form.shippingPerKg}
                  error={parsed.errors.shippingPerKg}
                  helper="Ví dụ 35.000."
                  suffix="VND/kg"
                  onChange={(value) => update("shippingPerKg", value)}
                />
              </div>
            </CalculatorSection>

            <AdditionalCostsSection
              form={form}
              parsed={parsed}
              expanded={showAdditionalCosts}
              onToggle={() => setShowAdditionalCosts((current) => !current)}
              onChange={update}
            />

            <CalculatorSection title="Phương pháp tính giá" description="Chọn cách bạn muốn xác định giá bán.">
              <SegmentedControl label="Cách tính giá bán">
                <SegmentButton
                  active={form.calculationMode === "costPercentage"}
                  onClick={() => update("calculationMode", "costPercentage")}
                  title="Vốn theo % giá bán"
                  description="Ví dụ tổng vốn chiếm 70% giá bán"
                />
                <SegmentButton
                  active={form.calculationMode === "markup"}
                  onClick={() => update("calculationMode", "markup")}
                  title="Cộng lãi trên vốn"
                  description="Ví dụ cộng thêm 30% trên tổng vốn"
                />
              </SegmentedControl>
              {form.calculationMode === "costPercentage" ? (
                <PercentageInput
                  id="cost-percentage"
                  label="Vốn chiếm bao nhiêu phần trăm giá bán"
                  value={form.costPercentage}
                  error={parsed.errors.costPercentage}
                  suffix="%"
                  onChange={(value) => update("costPercentage", value)}
                />
              ) : (
                <PercentageInput
                  id="markup-percentage"
                  label="Phần trăm lãi trên tiền vốn"
                  value={form.markupPercentage}
                  error={parsed.errors.markupPercentage}
                  suffix="%"
                  onChange={(value) => update("markupPercentage", value)}
                />
              )}
            </CalculatorSection>

            <RoundingSelector form={form} parsed={parsed} result={result} onChange={update} />

          </section>

          {usesMobileResultDialog ? null : (
            <aside className="result-column">
              <ResultSummary
                result={result}
                error={calculationError}
                copyStatus={copyStatus}
                onCopySummary={() => void copyText(summaryText(form, result), "Đã sao chép kết quả", setCopyStatus)}
                onCopyBreakdown={() => void copyText(breakdown, "Đã sao chép chi tiết", setCopyStatus)}
              />
              <CalculationBreakdown text={breakdown} expanded={showBreakdown} onToggle={() => setShowBreakdown((current) => !current)} />
            </aside>
          )}
        </div>
      </div>
      <MobileResultBar result={result} onExpand={openMobileResult} />
      <MobileResultDialog
        result={result}
        open={showMobileResult}
        breakdown={breakdown}
        breakdownExpanded={showBreakdown}
        copyStatus={copyStatus}
        onClose={() => setShowMobileResult(false)}
        onToggleBreakdown={() => setShowBreakdown((current) => !current)}
        onCopySummary={() => void copyText(summaryText(form, result), "Đã sao chép kết quả", setCopyStatus)}
        onCopyBreakdown={() => void copyText(breakdown, "Đã sao chép chi tiết", setCopyStatus)}
      />
      <div className="sr-only" aria-live="polite">
        {copyStatus}
      </div>
    </main>
  );
}

function CalculatorSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="calculator-section">
      <div className="section-heading">
        <h2>{title}</h2>
        {description === undefined ? null : <p>{description}</p>}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

function CurrencySelector({ value, onChange }: { value: SupportedCurrency; onChange: (value: SupportedCurrency) => void }) {
  return (
    <FormField id="currency" label="Tiền tệ" helper="Chọn tiền tệ của giá hàng.">
      <select id="currency" className="plain-input select-input" value={value} onChange={(event) => onChange(event.target.value as SupportedCurrency)}>
        {SUPPORTED_BASE_CURRENCIES.map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </select>
    </FormField>
  );
}

function SegmentedControl({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="segmented-grid">{children}</div>
    </fieldset>
  );
}

function SegmentButton({ active, title, description, onClick }: { active: boolean; title: string; description: string; onClick: () => void }) {
  return (
    <button className={`segment-button ${active ? "segment-button-active" : ""}`} type="button" aria-pressed={active} onClick={onClick}>
      <span className="segment-title">
        {title}
        <span className="segment-check" aria-hidden="true">
          ✓
        </span>
      </span>
      <small>{description}</small>
      <em>{title === "Vốn theo % giá bán" ? "Giá bán = Tổng vốn ÷ 70%" : "Giá bán = Tổng vốn × 130%"}</em>
    </button>
  );
}

function AdditionalCostsSection({
  form,
  parsed,
  expanded,
  onToggle,
  onChange,
}: {
  form: CalculatorFormState;
  parsed: ParsedForm;
  expanded: boolean;
  onToggle: () => void;
  onChange: <K extends keyof CalculatorFormState>(key: K, value: CalculatorFormState[K]) => void;
}) {
  const additionalTotal =
    parsed.success ? parsed.input.domesticShipping.plus(parsed.input.serviceFee).plus(parsed.input.customsFee).plus(parsed.input.packagingFee).plus(parsed.input.otherFee) : null;

  return (
    <CalculatorSection
      title="Chi phí bổ sung"
      description={additionalTotal === null || additionalTotal.isZero() ? "Thêm các khoản phát sinh nếu có." : `Tổng chi phí bổ sung: ${formatVND(additionalTotal)}`}
    >
      <button className="disclosure-button" type="button" aria-expanded={expanded} onClick={onToggle}>
        <span>{expanded ? "Ẩn chi phí khác" : "Thêm chi phí khác"}</span>
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      {expanded ? (
        <div className="field-grid field-grid-three">
          <MoneyInput id="domestic-shipping" label="Vận chuyển nội địa" value={form.domesticShipping} error={parsed.errors.domesticShipping} suffix="VND" onChange={(value) => onChange("domesticShipping", value)} />
          <MoneyInput id="service-fee" label="Phí dịch vụ" value={form.serviceFee} error={parsed.errors.serviceFee} suffix="VND" onChange={(value) => onChange("serviceFee", value)} />
          <MoneyInput id="customs-fee" label="Phí hải quan" value={form.customsFee} error={parsed.errors.customsFee} suffix="VND" onChange={(value) => onChange("customsFee", value)} />
          <MoneyInput id="packaging-fee" label="Phí đóng gói" value={form.packagingFee} error={parsed.errors.packagingFee} suffix="VND" onChange={(value) => onChange("packagingFee", value)} />
          <MoneyInput id="other-fee" label="Chi phí khác" value={form.otherFee} error={parsed.errors.otherFee} suffix="VND" onChange={(value) => onChange("otherFee", value)} />
        </div>
      ) : (
        <p className="muted-text">Các khoản đang để 0 ₫ và vẫn được tính chính xác.</p>
      )}
    </CalculatorSection>
  );
}

function RoundingSelector({
  form,
  parsed,
  result,
  onChange,
}: {
  form: CalculatorFormState;
  parsed: ParsedForm;
  result: ReturnType<typeof calculateImportPrice> | null;
  onChange: <K extends keyof CalculatorFormState>(key: K, value: CalculatorFormState[K]) => void;
}) {
  return (
    <CalculatorSection title="Làm tròn giá bán" description="So sánh giá chính xác và giá sau làm tròn trước khi chốt.">
      <fieldset>
        <legend className="field-label">Quy tắc làm tròn</legend>
        <div className="rounding-pills">
          {roundingOptions.map((option) => (
            <button
              key={option.value}
              className={`rounding-pill ${form.roundingChoice === option.value ? "rounding-pill-active" : ""}`}
              type="button"
              aria-pressed={form.roundingChoice === option.value}
              onClick={() => onChange("roundingChoice", option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      {form.roundingChoice === "custom" ? (
        <MoneyInput id="custom-rounding" label="Bước làm tròn tùy chỉnh" value={form.customRounding} error={parsed.errors.customRounding} suffix="VND" onChange={(value) => onChange("customRounding", value)} />
      ) : null}
      <div className="rounding-comparison">
        <ResultMini label="Giá chính xác" value={result === null ? "..." : formatVND(result.exactSellingPrice)} />
        <ResultMini label="Giá sau làm tròn" value={result === null ? "..." : formatVND(result.roundedSellingPrice)} highlight />
        <ResultMini label="Lợi nhuận sau làm tròn" value={result === null ? "..." : formatVND(result.profitAfterRounding)} />
      </div>
    </CalculatorSection>
  );
}

function ResultSummary({
  result,
  error,
  copyStatus,
  onCopySummary,
  onCopyBreakdown,
}: {
  result: ReturnType<typeof calculateImportPrice> | null;
  error: string | null;
  copyStatus: string;
  onCopySummary: () => void;
  onCopyBreakdown: () => void;
}) {
  return (
    <section className="result-card" aria-live="polite" aria-atomic="true">
      {result === null ? (
        <div className="empty-result">
          <div className="empty-content">
            <div className="empty-icon" aria-hidden="true">
              IP
            </div>
            <div className="empty-copy">
              <h3 className="empty-title">{error ?? "Nhập thông tin sản phẩm và chi phí để xem giá bán đề xuất."}</h3>
              <p className="empty-description">Kết quả sẽ cập nhật ngay khi các trường bắt buộc hợp lệ.</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="result-hero">
            <p className="result-kicker">Giá bán đề xuất</p>
            <p className="selling-price">{formatVND(result.roundedSellingPrice)}</p>
            <p className="exact-price">Giá chính xác: {formatVND(result.exactSellingPrice)}</p>
            <div className="hero-metrics">
              <ResultMini label="Lợi nhuận dự kiến" value={formatVND(result.profitAfterRounding)} highlight />
              <ResultMini label="Biên lợi nhuận" value={`${formatDecimal(result.profitMargin, 2)}%`} highlight />
            </div>
          </div>
          <dl className="result-metrics">
            <ResultRow label="Tổng tiền vốn" value={formatVND(result.totalCost)} />
            <ResultRow label="Tiền hàng" value={formatVND(result.productCost)} />
            <ResultRow label="Phí vận chuyển" value={formatVND(result.shippingCost)} />
            <ResultRow label="Chi phí bổ sung" value={formatVND(result.additionalCosts)} />
            <ResultRow label="Lợi nhuận dự kiến" value={formatVND(result.profitAfterRounding)} tone="positive" />
            <ResultRow label="Biên lợi nhuận" value={`${formatDecimal(result.profitMargin, 2)}%`} />
            <ResultRow label="Phần trăm lãi trên vốn" value={`${formatDecimal(result.markupOnCost, 2)}%`} />
          </dl>
          <div className="result-actions">
            <button className="primary-button" type="button" onClick={onCopySummary}>
              Sao chép kết quả
            </button>
            <button className="secondary-button" type="button" onClick={onCopyBreakdown}>
              Sao chép chi tiết
            </button>
          </div>
          {copyStatus.length > 0 ? <p className="copy-toast result-copy-toast">{copyStatus}</p> : null}
        </>
      )}
    </section>
  );
}

function CalculationBreakdown({ text, expanded, onToggle }: { text: string; expanded: boolean; onToggle: () => void }) {
  return (
    <section className="breakdown-card">
      <button className="breakdown-toggle" type="button" aria-expanded={expanded} onClick={onToggle}>
        <span className="desktop-label">Chi tiết tính toán</span>
        <span className="mobile-label">Xem chi tiết cách tính</span>
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      {expanded ? (
        <div className="breakdown-text">
          {text.length === 0
            ? "Chưa có phép tính hợp lệ."
            : text.split("\n\n").map((block) => {
                const [title = "", ...lines] = block.split("\n");
                return (
                  <div className="breakdown-block" key={block}>
                    <h3>{title}</h3>
                    {lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                );
              })}
        </div>
      ) : null}
    </section>
  );
}

function ResultRow({ label, value, tone }: { label: string; value: string; tone?: "positive" }) {
  return (
    <div className="result-row">
      <dt>{label}</dt>
      <dd className={tone === "positive" ? "positive-value" : undefined}>{value}</dd>
    </div>
  );
}

function ResultMini({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={highlight ? "mini-result mini-result-highlight" : "mini-result"}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MobileResultDialog({
  result,
  open,
  breakdown,
  breakdownExpanded,
  copyStatus,
  onClose,
  onToggleBreakdown,
  onCopySummary,
  onCopyBreakdown,
}: {
  result: ReturnType<typeof calculateImportPrice> | null;
  open: boolean;
  breakdown: string;
  breakdownExpanded: boolean;
  copyStatus: string;
  onClose: () => void;
  onToggleBreakdown: () => void;
  onCopySummary: () => void;
  onCopyBreakdown: () => void;
}) {
  if (!open || result === null) {
    return null;
  }

  return (
    <div className="mobile-result-dialog" role="dialog" aria-modal="true" aria-labelledby="mobile-result-title">
      <div className="mobile-result-dialog-header">
        <div>
          <span>Kết quả</span>
          <h2 id="mobile-result-title">Giá bán đề xuất</h2>
        </div>
        <button className="mobile-result-close" type="button" aria-label="Đóng kết quả" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="mobile-result-dialog-body">
        <ResultSummary
          result={result}
          error={null}
          copyStatus={copyStatus}
          onCopySummary={onCopySummary}
          onCopyBreakdown={onCopyBreakdown}
        />
        <CalculationBreakdown text={breakdown} expanded={breakdownExpanded} onToggle={onToggleBreakdown} />
      </div>
    </div>
  );
}

function MobileResultBar({ result, onExpand }: { result: ReturnType<typeof calculateImportPrice> | null; onExpand: () => void }) {
  if (result === null) {
    return null;
  }
  return (
    <div className="mobile-result-bar">
      <div>
        <span>Giá bán đề xuất</span>
        <strong>{formatVND(result.roundedSellingPrice)}</strong>
      </div>
      <button type="button" onClick={onExpand}>
        Xem kết quả
      </button>
    </div>
  );
}

type ParsedForm =
  | {
      success: true;
      input: CalculatorDecimalInput;
      pricing: CalculatorPricingInput;
      normalized: Record<string, string>;
      errors: Record<string, string | undefined>;
    }
  | {
      success: false;
      errors: Record<string, string | undefined>;
    };

function parseForm(form: CalculatorFormState): ParsedForm {
  const errors: Record<string, string | undefined> = {};
  const normalized: Record<string, string> = {};

  function required(key: keyof CalculatorFormState, kind: DecimalKind): Decimal | null {
    const value = form[key];
    if (typeof value !== "string") {
      return null;
    }
    const parsed = parseLocalizedDecimal(value, kind);
    if (!parsed.success) {
      errors[key] = parsed.error;
      return null;
    }
    normalized[key] = parsed.normalized;
    return parsed.value;
  }

  const productPrice = required("productPrice", "money");
  const exchangeRate = required("exchangeRate", "exchangeRate");
  const weightKg = required("weightKg", "weight");
  const shippingPerKg = required("shippingPerKg", "money");
  const domesticShipping = required("domesticShipping", "money");
  const serviceFee = required("serviceFee", "money");
  const customsFee = required("customsFee", "money");
  const packagingFee = required("packagingFee", "money");
  const otherFee = required("otherFee", "money");
  const customRounding = form.roundingChoice === "custom" ? required("customRounding", "money") : new Decimal("1");

  const costPercentage = form.calculationMode === "costPercentage" ? required("costPercentage", "percentage") : null;
  if (costPercentage !== null && (costPercentage.lte("0") || costPercentage.gt("100"))) {
    errors.costPercentage = "Phần trăm phải lớn hơn 0 và không vượt quá 100";
  }

  const markupPercentage = form.calculationMode === "markup" ? required("markupPercentage", "percentage") : null;

  if (customRounding?.lte("0") === true) {
    errors.customRounding = "Bước làm tròn phải lớn hơn 0";
  }

  const hasErrors = Object.values(errors).some((validationError) => validationError !== undefined);
  if (
    hasErrors ||
    productPrice === null ||
    exchangeRate === null ||
    weightKg === null ||
    shippingPerKg === null ||
    domesticShipping === null ||
    serviceFee === null ||
    customsFee === null ||
    packagingFee === null ||
    otherFee === null ||
    customRounding === null
  ) {
    return { success: false, errors };
  }

  const input: CalculatorDecimalInput = {
    productPrice,
    exchangeRate,
    weightKg,
    shippingPerKg,
    domesticShipping,
    serviceFee,
    customsFee,
    packagingFee,
    otherFee,
  };

  const rounding = buildRoundingOption(form.roundingChoice, customRounding);

  if (form.calculationMode === "costPercentage") {
    if (costPercentage === null) {
      return { success: false, errors };
    }
    return { success: true, input, pricing: { mode: "costPercentage", costPercentage, rounding }, normalized, errors };
  }

  if (markupPercentage === null) {
    return { success: false, errors };
  }
  return { success: true, input, pricing: { mode: "markup", markupPercentage, rounding }, normalized, errors };
}

function buildRoundingOption(choice: RoundingChoice, customStep: Decimal): RoundingOption {
  switch (choice) {
    case "nearest1000":
      return { type: "nearest", step: new Decimal("1000") };
    case "up1000":
      return { type: "up", step: new Decimal("1000") };
    case "up5000":
      return { type: "up", step: new Decimal("5000") };
    case "up10000":
      return { type: "up", step: new Decimal("10000") };
    case "up50000":
      return { type: "up", step: new Decimal("50000") };
    case "custom":
      return { type: "up", step: customStep };
    case "none":
      return { type: "none" };
  }
}

function buildBreakdown(form: CalculatorFormState, parsed: Extract<ParsedForm, { success: true }>, result: NonNullable<ReturnType<typeof calculateImportPrice>>): string {
  const productPrice = formatDecimal(parsed.input.productPrice, 4);
  const exchangeRate = formatDecimal(parsed.input.exchangeRate, 4);
  const weight = formatDecimal(parsed.input.weightKg, 4);
  const shippingPerKg = formatDecimal(parsed.input.shippingPerKg, 4);
  const baseLines = [
    form.productName.trim().length > 0 ? `Sản phẩm: ${form.productName.trim()}` : "",
    `Tiền hàng\n${productPrice} ${form.currency} × ${exchangeRate} VND\n= ${formatVND(result.productCost)}`,
    `Vận chuyển\n${weight} kg × ${shippingPerKg} VND/kg\n= ${formatVND(result.shippingCost)}`,
    `Chi phí thêm\n${formatVND(result.additionalCosts)}`,
    `Tổng vốn\n${formatVND(result.productCost)} + ${formatVND(result.shippingCost)} + ${formatVND(result.additionalCosts)}\n= ${formatVND(result.totalCost)}`,
  ].filter((line) => line.length > 0);

  const pricingLine =
    parsed.pricing.mode === "costPercentage"
      ? `Giá bán\n${formatVND(result.totalCost)} ÷ ${formatDecimal(parsed.pricing.costPercentage, 4)}%\n= ${formatVND(result.exactSellingPrice)}`
      : `Giá bán\n${formatVND(result.totalCost)} × (1 + ${formatDecimal(parsed.pricing.markupPercentage, 4)}%)\n= ${formatVND(result.exactSellingPrice)}`;

  return [
    ...baseLines,
    pricingLine,
    `Giá bán sau làm tròn\n${formatVND(result.roundedSellingPrice)}`,
    `Lợi nhuận\n${formatVND(result.roundedSellingPrice)} − ${formatVND(result.totalCost)}\n= ${formatVND(result.profitAfterRounding)}`,
  ].join("\n\n");
}

function summaryText(form: CalculatorFormState, result: ReturnType<typeof calculateImportPrice> | null): string {
  if (result === null) {
    return "";
  }
  return [
    form.productName.trim().length > 0 ? `Sản phẩm: ${form.productName.trim()}` : "Sản phẩm chưa đặt tên",
    `Giá bán đề xuất: ${formatVND(result.roundedSellingPrice)}`,
    `Tổng tiền vốn: ${formatVND(result.totalCost)}`,
    `Lợi nhuận dự kiến: ${formatVND(result.profitAfterRounding)}`,
    `Biên lợi nhuận: ${formatDecimal(result.profitMargin, 2)}%`,
  ].join("\n");
}

async function copyText(text: string, successMessage: string, setStatus: (value: string) => void): Promise<void> {
  await navigator.clipboard.writeText(text);
  setStatus(successMessage);
  window.setTimeout(() => setStatus(""), 1800);
}

function hasAdditionalCosts(form: CalculatorFormState): boolean {
  return [form.domesticShipping, form.serviceFee, form.customsFee, form.packagingFee, form.otherFee].some((value) => value !== "" && value !== "0");
}

function loadFormState(): CalculatorFormState {
  const raw = localStorage.getItem(storageKey);
  if (raw === null) {
    return sampleState;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<CalculatorFormState>;
    const currency = typeof parsed.currency === "string" && (SUPPORTED_BASE_CURRENCIES as readonly string[]).includes(parsed.currency) ? parsed.currency : sampleState.currency;
    const exchangeRateMode = parsed.exchangeRateMode === "automatic" || parsed.exchangeRateMode === "manual" ? parsed.exchangeRateMode : sampleState.exchangeRateMode;
    return { ...sampleState, ...parsed, currency, exchangeRateMode };
  } catch {
    return sampleState;
  }
}
