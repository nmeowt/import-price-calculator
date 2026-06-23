import * as React from "react";
import { ExchangeRateStatus } from "import-price-calculator";

export const Loading = () => (
  <ExchangeRateStatus status="loading" cached={false} rateDate={null} fetchedAt={null} errorMessage={null} />
);

export const Success = () => (
  <ExchangeRateStatus
    status="success"
    cached={false}
    rateDate="2026-06-23"
    fetchedAt="2026-06-24T08:15:00.000Z"
    errorMessage={null}
  />
);

export const Cached = () => (
  <ExchangeRateStatus
    status="success"
    cached={true}
    rateDate="2026-06-20"
    fetchedAt="2026-06-20T02:00:00.000Z"
    errorMessage={null}
  />
);

export const ErrorState = () => (
  <ExchangeRateStatus
    status="error"
    cached={false}
    rateDate={null}
    fetchedAt={null}
    errorMessage="Không thể tải tỷ giá từ Frankfurter. Vui lòng thử lại."
  />
);
