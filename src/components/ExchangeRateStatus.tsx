import type { ExchangeRateStatus as Status } from "@/domain/exchange-rate-types";
import { formatIsoDateToVietnamese } from "@/lib/exchange-rate/format-exchange-rate";

type ExchangeRateStatusProps = {
  status: Status;
  cached: boolean;
  rateDate: string | null;
  fetchedAt: string | null;
  errorMessage: string | null;
};

const fetchedAtFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function ExchangeRateStatus({ status, cached, rateDate, fetchedAt, errorMessage }: ExchangeRateStatusProps) {
  return (
    <div className="exchange-status-block">
      {status === "loading" ? (
        <p className="exchange-status" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang cập nhật tỷ giá…
        </p>
      ) : null}

      {status === "error" && errorMessage !== null ? <p className="status-error">{errorMessage}</p> : null}

      {status === "success" ? (
        <div className="exchange-meta">
          <span>Nguồn: Frankfurter</span>
          {rateDate !== null ? <span>Tỷ giá ngày: {formatIsoDateToVietnamese(rateDate)}</span> : null}
          {fetchedAt !== null ? <span>Lấy dữ liệu lúc: {formatFetchedAt(fetchedAt)}</span> : null}
          {cached ? <span className="exchange-cache-tag">Dùng bản lưu tạm</span> : null}
        </div>
      ) : null}
    </div>
  );
}

function formatFetchedAt(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return fetchedAtFormatter.format(date);
}
