import type { ExchangeRateMode } from "@/domain/exchange-rate-types";

type ExchangeRateModeSelectorProps = {
  mode: ExchangeRateMode;
  onChange: (mode: ExchangeRateMode) => void;
};

export function ExchangeRateModeSelector({ mode, onChange }: ExchangeRateModeSelectorProps) {
  return (
    <fieldset>
      <legend className="field-label">Chế độ tỷ giá</legend>
      <div className="segmented-grid">
        <button
          className={`segment-button ${mode === "automatic" ? "segment-button-active" : ""}`}
          type="button"
          aria-pressed={mode === "automatic"}
          onClick={() => onChange("automatic")}
        >
          <span>Tự động</span>
          <small>Tải từ Frankfurter</small>
        </button>
        <button
          className={`segment-button ${mode === "manual" ? "segment-button-active" : ""}`}
          type="button"
          aria-pressed={mode === "manual"}
          onClick={() => onChange("manual")}
        >
          <span>Thủ công</span>
          <small>Bạn chủ động nhập tỷ giá</small>
        </button>
      </div>
    </fieldset>
  );
}
