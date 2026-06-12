import { useCallback, useEffect, useRef, useState } from "react";
import type { SupportedCurrency } from "@/domain/currencies";
import {
  ExchangeRateError,
  friendlyExchangeRateMessage,
  type CachedExchangeRate,
  type ExchangeRateStatus,
} from "@/domain/exchange-rate-types";
import { CACHE_TTL_MS, readCache, writeCache } from "@/lib/exchange-rate/exchange-rate-cache";
import { fetchExchangeRate } from "@/services/frankfurter-exchange-rate";

export type StaleExchangeRate = {
  rate: string;
  rateDate: string;
  fetchedAt: string;
};

export type UseExchangeRateOptions = {
  currency: SupportedCurrency;
  enabled: boolean;
};

export type UseExchangeRateResult = {
  status: ExchangeRateStatus;
  marketRate: string;
  rateDate: string | null;
  fetchedAt: string | null;
  cached: boolean;
  errorMessage: string | null;
  staleRate: StaleExchangeRate | null;
  refresh: () => Promise<void>;
};

type InternalState = {
  status: ExchangeRateStatus;
  marketRate: string;
  rateDate: string | null;
  fetchedAt: string | null;
  cached: boolean;
  errorMessage: string | null;
  staleRate: StaleExchangeRate | null;
};

const IDLE_STATE: InternalState = {
  status: "idle",
  marketRate: "",
  rateDate: null,
  fetchedAt: null,
  cached: false,
  errorMessage: null,
  staleRate: null,
};

function freshCacheState(currency: SupportedCurrency, enabled: boolean): InternalState {
  if (!enabled) {
    return IDLE_STATE;
  }
  const read = readCache(currency, new Date());
  if (read.state === "fresh") {
    return {
      status: "success",
      marketRate: read.entry.rate,
      rateDate: read.entry.rateDate,
      fetchedAt: read.entry.fetchedAt,
      cached: true,
      errorMessage: null,
      staleRate: null,
    };
  }
  return IDLE_STATE;
}

export function useExchangeRate({ currency, enabled }: UseExchangeRateOptions): UseExchangeRateResult {
  const [state, setState] = useState<InternalState>(() => freshCacheState(currency, enabled));

  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const inFlightRef = useRef(false);

  const runFetch = useCallback(
    async (targetCurrency: SupportedCurrency, force: boolean): Promise<void> => {
      // Prevent duplicate concurrent requests (e.g. rapid refresh clicks).
      if (inFlightRef.current) {
        return;
      }

      if (!force) {
        const read = readCache(targetCurrency, new Date());
        if (read.state === "fresh") {
          setState({
            status: "success",
            marketRate: read.entry.rate,
            rateDate: read.entry.rateDate,
            fetchedAt: read.entry.fetchedAt,
            cached: true,
            errorMessage: null,
            staleRate: null,
          });
          return;
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      inFlightRef.current = true;

      setState((current) => ({
        ...current,
        status: "loading",
        errorMessage: null,
      }));

      try {
        const result = await fetchExchangeRate(targetCurrency, controller.signal);
        if (requestId !== requestIdRef.current) {
          return;
        }
        const fetchedAtMs = new Date(result.fetchedAt).getTime();
        const expiresAt = new Date(fetchedAtMs + CACHE_TTL_MS).toISOString();
        const entry: CachedExchangeRate = {
          baseCurrency: result.baseCurrency,
          quoteCurrency: "VND",
          rate: result.rate,
          rateDate: result.rateDate,
          fetchedAt: result.fetchedAt,
          expiresAt,
          source: "Frankfurter",
        };
        writeCache(entry);
        setState({
          status: "success",
          marketRate: result.rate,
          rateDate: result.rateDate,
          fetchedAt: result.fetchedAt,
          cached: false,
          errorMessage: null,
          staleRate: null,
        });
      } catch (error) {
        // Aborted requests must never write React state.
        if (error instanceof ExchangeRateError && error.code === "ABORTED") {
          return;
        }
        if (requestId !== requestIdRef.current) {
          return;
        }
        const stale = readStaleFallback(targetCurrency);
        setState((current) => ({
          ...current,
          status: "error",
          errorMessage: friendlyExchangeRateMessage(error),
          staleRate: stale,
        }));
      } finally {
        if (requestId === requestIdRef.current) {
          inFlightRef.current = false;
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled) {
      abortRef.current?.abort();
      requestIdRef.current += 1;
      inFlightRef.current = false;
      setState(IDLE_STATE);
      return;
    }

    void runFetch(currency, false);

    return () => {
      abortRef.current?.abort();
      requestIdRef.current += 1;
      inFlightRef.current = false;
    };
  }, [currency, enabled, runFetch]);

  const refresh = useCallback(async (): Promise<void> => {
    if (!enabled) {
      return;
    }
    await runFetch(currency, true);
  }, [currency, enabled, runFetch]);

  return {
    status: state.status,
    marketRate: state.marketRate,
    rateDate: state.rateDate,
    fetchedAt: state.fetchedAt,
    cached: state.cached,
    errorMessage: state.errorMessage,
    staleRate: state.staleRate,
    refresh,
  };
}

function readStaleFallback(currency: SupportedCurrency): StaleExchangeRate | null {
  const read = readCache(currency, new Date());
  if (read.state === "stale") {
    return { rate: read.entry.rate, rateDate: read.entry.rateDate, fetchedAt: read.entry.fetchedAt };
  }
  return null;
}
