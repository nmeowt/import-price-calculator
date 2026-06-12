import type { QuoteCurrency, SupportedCurrency } from "@/domain/currencies";

export type ExchangeRateMode = "automatic" | "manual";
export type ExchangeRateStatus = "idle" | "loading" | "success" | "error";

/**
 * Normalized result of a single Frankfurter rate lookup. The `rate` field is
 * always an exact decimal string — it is never a JavaScript number.
 */
export type ExchangeRateResult = {
  baseCurrency: SupportedCurrency;
  quoteCurrency: QuoteCurrency;
  rate: string;
  source: "Frankfurter";
  rateDate: string;
  fetchedAt: string;
  cached: boolean;
};

/**
 * Shape persisted to localStorage. Only normalized strings are stored —
 * never Decimal objects, Error objects, raw responses, or numeric rates.
 */
export type CachedExchangeRate = {
  baseCurrency: SupportedCurrency;
  quoteCurrency: QuoteCurrency;
  rate: string;
  rateDate: string;
  fetchedAt: string;
  expiresAt: string;
  source: "Frankfurter";
};

/** Discriminated error codes raised by the exchange-rate pipeline. */
export type ExchangeRateErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "ABORTED"
  | "OFFLINE"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "SERVER_ERROR"
  | "INVALID_CURRENCY"
  | "INVALID_PROVIDER_RESPONSE"
  | "INVALID_PROVIDER_RATE";

export class ExchangeRateError extends Error {
  readonly code: ExchangeRateErrorCode;

  constructor(code: ExchangeRateErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ExchangeRateError";
    this.code = code;
  }
}

const FRIENDLY_MESSAGES: Record<ExchangeRateErrorCode, string> = {
  NETWORK_ERROR: "Không thể kết nối đến dịch vụ tỷ giá.",
  TIMEOUT: "Yêu cầu lấy tỷ giá đã hết thời gian.",
  ABORTED: "Yêu cầu lấy tỷ giá đã bị hủy.",
  OFFLINE: "Bạn đang ngoại tuyến.",
  RATE_LIMITED: "Dịch vụ tỷ giá đang giới hạn yêu cầu.",
  NOT_FOUND: "Không tìm thấy tỷ giá cho loại tiền đã chọn.",
  SERVER_ERROR: "Không thể kết nối đến dịch vụ tỷ giá.",
  INVALID_CURRENCY: "Không tìm thấy tỷ giá cho loại tiền đã chọn.",
  INVALID_PROVIDER_RESPONSE: "Dữ liệu tỷ giá trả về không hợp lệ.",
  INVALID_PROVIDER_RATE: "Dữ liệu tỷ giá trả về không hợp lệ.",
};

export function friendlyExchangeRateMessage(error: unknown): string {
  if (error instanceof ExchangeRateError) {
    return FRIENDLY_MESSAGES[error.code];
  }
  return FRIENDLY_MESSAGES.NETWORK_ERROR;
}
