import { AppliedRateInput } from "@/components/AppliedRateInput";
import { ExchangeRateModeSelector } from "@/components/ExchangeRateModeSelector";
import { ExchangeRateStatus } from "@/components/ExchangeRateStatus";
import type { SupportedCurrency } from "@/domain/currencies";
import type { ExchangeRateMode, ExchangeRateStatus as Status } from "@/domain/exchange-rate-types";
import type { StaleExchangeRate } from "@/hooks/use-exchange-rate";
import { formatExchangeRate, formatIsoDateToVietnamese } from "@/lib/exchange-rate/format-exchange-rate";

type ExchangeRateSectionProps = {
  mode: ExchangeRateMode;
  currency: SupportedCurrency;
  onModeChange: (mode: ExchangeRateMode) => void;

  status: Status;
  marketRate: string;
  rateDate: string | null;
  fetchedAt: string | null;
  cached: boolean;
  errorMessage: string | null;
  staleRate: StaleExchangeRate | null;
  onRefresh: () => void;

  appliedRate: string;
  appliedRateError?: string | undefined;
  manuallyOverridden: boolean;
  onAppliedRateChange: (value: string) => void;
  onUseMarketRate: () => void;
  onUseStaleRate: () => void;
};

export function ExchangeRateSection(props: ExchangeRateSectionProps) {
  const {
    mode,
    currency,
    onModeChange,
    status,
    marketRate,
    rateDate,
    fetchedAt,
    cached,
    errorMessage,
    staleRate,
    onRefresh,
    appliedRate,
    appliedRateError,
    manuallyOverridden,
    onAppliedRateChange,
    onUseMarketRate,
    onUseStaleRate,
  } = props;

  const hasMarketRate = marketRate.length > 0;
  const isLoading = status === "loading";

  return (
    <div className="exchange-panel">
      <ExchangeRateModeSelector mode={mode} onChange={onModeChange} />

      {mode === "automatic" ? (
        <>
          <div className="exchange-reference">
            <p className="exchange-panel-title">Tỷ giá tham chiếu</p>
            <p className="exchange-rate-line">
              1 {currency} = {hasMarketRate ? `${formatExchangeRate(marketRate)} VND` : "…"}
            </p>
          </div>

          <ExchangeRateStatus status={status} cached={cached} rateDate={rateDate} fetchedAt={fetchedAt} errorMessage={errorMessage} />

          {staleRate !== null ? (
            <div className="exchange-stale" role="alert">
              <p>Tỷ giá đã hết hạn và chỉ được dùng để tham khảo.</p>
              <p className="muted-text">
                Tỷ giá ngày {formatIsoDateToVietnamese(staleRate.rateDate)}: 1 {currency} = {formatExchangeRate(staleRate.rate)} VND
              </p>
              <button className="secondary-button" type="button" onClick={onUseStaleRate}>
                Dùng tỷ giá đã hết hạn
              </button>
            </div>
          ) : null}

          <AppliedRateInput currency={currency} value={appliedRate} error={appliedRateError} label="Tỷ giá áp dụng" onChange={onAppliedRateChange} />

          <div className="exchange-action-row">
            <button className="secondary-button" type="button" onClick={onRefresh} disabled={isLoading}>
              {status === "error" ? "Thử lại" : "Làm mới"}
            </button>
            <button className="secondary-button" type="button" onClick={onUseMarketRate} disabled={!hasMarketRate || !manuallyOverridden}>
              Dùng tỷ giá tham chiếu
            </button>
            <button className="secondary-button" type="button" onClick={() => onModeChange("manual")}>
              Nhập thủ công
            </button>
          </div>

          <p className="muted-text">Tỷ giá tham chiếu có thể khác tỷ giá thanh toán thực tế.</p>
        </>
      ) : (
        <>
          <AppliedRateInput currency={currency} value={appliedRate} error={appliedRateError} label="Tỷ giá thủ công" onChange={onAppliedRateChange} />
          <p className="muted-text">Nhập tỷ giá thanh toán thực tế từ ngân hàng, đại lý Alipay hoặc dịch vụ nhập hàng.</p>
        </>
      )}
    </div>
  );
}
