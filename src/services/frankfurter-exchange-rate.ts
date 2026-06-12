import { parse } from "lossless-json";
import { isSupportedBaseCurrency, type SupportedCurrency } from "@/domain/currencies";
import { ExchangeRateError, type ExchangeRateResult } from "@/domain/exchange-rate-types";
import { validateFrankfurterResponse } from "@/lib/exchange-rate/validate-exchange-rate";

const FRANKFURTER_BASE_URL = "https://api.frankfurter.dev/v2";
const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Fetch a single CNY→VND style rate directly from the public Frankfurter v2
 * API. No API key, registration, backend proxy, or credentials are involved.
 * The response is parsed with lossless-json so the exact decimal token reaches
 * Decimal without ever passing through a JavaScript Number.
 */
export async function fetchExchangeRate(baseCurrency: SupportedCurrency, signal?: AbortSignal): Promise<ExchangeRateResult> {
  if (!isSupportedBaseCurrency(baseCurrency)) {
    throw new ExchangeRateError("INVALID_CURRENCY");
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new ExchangeRateError("OFFLINE");
  }

  const url = new URL(`${FRANKFURTER_BASE_URL}/rate/${baseCurrency}/VND`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  // Abort our request if the caller's signal aborts (currency change, unmount).
  const onExternalAbort = () => {
    controller.abort();
  };
  if (signal !== undefined) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "omit",
      signal: controller.signal,
    });
  } catch (error) {
    throw toFetchError(error, signal);
  } finally {
    clearTimeout(timeoutId);
    if (signal !== undefined) {
      signal.removeEventListener("abort", onExternalAbort);
    }
  }

  if (!response.ok) {
    throw errorForStatus(response.status);
  }

  const rawText = await response.text();
  let payload: unknown;
  try {
    payload = parse(rawText);
  } catch {
    throw new ExchangeRateError("INVALID_PROVIDER_RESPONSE");
  }

  const validated = validateFrankfurterResponse(payload, baseCurrency);

  return {
    baseCurrency,
    quoteCurrency: "VND",
    rate: validated.rate,
    source: "Frankfurter",
    rateDate: validated.rateDate,
    fetchedAt: new Date().toISOString(),
    cached: false,
  };
}

function toFetchError(error: unknown, externalSignal?: AbortSignal): ExchangeRateError {
  if (error instanceof DOMException && error.name === "AbortError") {
    // The caller aborted on purpose vs. our 10s timeout firing.
    if (externalSignal?.aborted) {
      return new ExchangeRateError("ABORTED");
    }
    return new ExchangeRateError("TIMEOUT");
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return new ExchangeRateError("OFFLINE");
  }
  return new ExchangeRateError("NETWORK_ERROR");
}

function errorForStatus(status: number): ExchangeRateError {
  if (status === 404 || status === 400 || status === 422) {
    return new ExchangeRateError("NOT_FOUND");
  }
  if (status === 429) {
    return new ExchangeRateError("RATE_LIMITED");
  }
  if (status >= 500) {
    return new ExchangeRateError("SERVER_ERROR");
  }
  return new ExchangeRateError("NETWORK_ERROR");
}
