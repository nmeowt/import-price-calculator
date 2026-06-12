import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CachedExchangeRate } from "@/domain/exchange-rate-types";
import { cacheKey, writeCache } from "@/lib/exchange-rate/exchange-rate-cache";
import { useExchangeRate } from "@/hooks/use-exchange-rate";

function rateBody(base: string, rate: string, date = "2026-06-12"): Response {
  return new Response(`{"date":"${date}","base":"${base}","quote":"VND","rate":${rate}}`, {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function freshCacheEntry(overrides: Partial<CachedExchangeRate> = {}): CachedExchangeRate {
  return {
    baseCurrency: "CNY",
    quoteCurrency: "VND",
    rate: "3815.42",
    rateDate: "2026-06-12",
    fetchedAt: "2026-06-12T10:30:00.000Z",
    expiresAt: "2999-01-01T00:00:00.000Z",
    source: "Frankfurter",
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useExchangeRate", () => {
  it("uses a fresh cache entry immediately without fetching", () => {
    const fetchMock = vi.fn(() => Promise.resolve(rateBody("CNY", "3815.42")));
    vi.stubGlobal("fetch", fetchMock);
    writeCache(freshCacheEntry());

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: true }));

    expect(result.current.status).toBe("success");
    expect(result.current.marketRate).toBe("3815.42");
    expect(result.current.cached).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches when there is no cache", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(rateBody("CNY", "3815.42")));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: true }));

    await waitFor(() => {
      expect(result.current.status).toBe("success");
    });
    expect(result.current.marketRate).toBe("3815.42");
    expect(result.current.cached).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fetch while disabled", () => {
    const fetchMock = vi.fn(() => Promise.resolve(rateBody("CNY", "3815.42")));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: false }));

    expect(result.current.status).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a new request when the currency changes but not on an unrelated rerender", async () => {
    const requestedUrls: string[] = [];
    const fetchMock = vi.fn((url: URL) => {
      requestedUrls.push(url.toString());
      return Promise.resolve(rateBody(url.toString().includes("/USD/") ? "USD" : "CNY", "1234"));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result, rerender } = renderHook((props: { currency: "CNY" | "USD" }) => useExchangeRate({ currency: props.currency, enabled: true }), {
      initialProps: { currency: "CNY" },
    });

    await waitFor(() => {
      expect(result.current.status).toBe("success");
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Rerender with identical props: no new request.
    rerender({ currency: "CNY" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Currency change: new request to the USD endpoint.
    rerender({ currency: "USD" });
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(requestedUrls[1]).toContain("/USD/VND");
  });

  it("refresh triggers a new request", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(rateBody("CNY", "3815.42")));
    vi.stubGlobal("fetch", fetchMock);
    writeCache(freshCacheEntry());

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: true }));
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.refresh();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not start concurrent requests on duplicate refresh clicks", async () => {
    let resolveFetch: ((response: Response) => void) | null = null;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    writeCache(freshCacheEntry());

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: true }));

    await act(async () => {
      const first = result.current.refresh();
      const second = result.current.refresh();
      resolveFetch?.(rateBody("CNY", "3905"));
      await Promise.all([first, second]);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("surfaces a friendly error and stale fallback when the request fails", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response("{}", { status: 500 })));
    vi.stubGlobal("fetch", fetchMock);
    // Seed an expired cache entry as the explicit fallback.
    localStorage.setItem(cacheKey("CNY"), JSON.stringify(freshCacheEntry({ expiresAt: "2000-01-01T00:00:00.000Z" })));

    const { result } = renderHook(() => useExchangeRate({ currency: "CNY", enabled: true }));

    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.errorMessage).toBe("Không thể kết nối đến dịch vụ tỷ giá.");
    expect(result.current.staleRate).not.toBeNull();
    expect(result.current.staleRate?.rate).toBe("3815.42");
  });
});
