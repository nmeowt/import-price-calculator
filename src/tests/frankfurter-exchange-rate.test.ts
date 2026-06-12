import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchExchangeRate } from "@/services/frankfurter-exchange-rate";

function jsonResponse(rawBody: string, status = 200): Response {
  return new Response(rawBody, { status, headers: { "content-type": "application/json" } });
}

function stubFetch(impl: (url: URL | RequestInfo, init?: RequestInit) => Promise<Response>) {
  const mock = vi.fn(impl);
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("fetchExchangeRate", () => {
  it("calls the single-pair endpoint with safe request options", async () => {
    const mock = stubFetch(() => Promise.resolve(jsonResponse('{"date":"2026-06-12","base":"CNY","quote":"VND","rate":3815.42}')));

    await fetchExchangeRate("CNY");

    expect(mock).toHaveBeenCalledTimes(1);
    const [url, init] = mock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe("https://api.frankfurter.dev/v2/rate/CNY/VND");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("omit");
    expect(init).not.toHaveProperty("mode", "no-cors");
    expect((init.headers as Record<string, string>).Accept).toBe("application/json");
  });

  it("preserves the exact decimal token through lossless parsing", async () => {
    stubFetch(() => Promise.resolve(jsonResponse('{"date":"2026-06-12","base":"CNY","quote":"VND","rate":3815.123456789123456789}')));

    const result = await fetchExchangeRate("CNY");

    expect(result.rate).toBe("3815.123456789123456789");
    expect(result.baseCurrency).toBe("CNY");
    expect(result.quoteCurrency).toBe("VND");
    expect(result.source).toBe("Frankfurter");
    expect(result.rateDate).toBe("2026-06-12");
    expect(result.cached).toBe(false);
  });

  it("loads a USD/VND rate", async () => {
    const mock = stubFetch(() => Promise.resolve(jsonResponse('{"date":"2026-06-12","base":"USD","quote":"VND","rate":25000}')));
    const result = await fetchExchangeRate("USD");
    expect((mock.mock.calls[0]?.[0] as URL).toString()).toBe("https://api.frankfurter.dev/v2/rate/USD/VND");
    expect(result.rate).toBe("25000");
  });

  it("rejects an unsupported currency before calling the network", async () => {
    const mock = stubFetch(() => Promise.resolve(jsonResponse("{}")));
    await expect(fetchExchangeRate("ABC" as never)).rejects.toMatchObject({ code: "INVALID_CURRENCY" });
    expect(mock).not.toHaveBeenCalled();
  });

  it("maps HTTP statuses to friendly error codes", async () => {
    stubFetch(() => Promise.resolve(jsonResponse("{}", 429)));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "RATE_LIMITED" });

    stubFetch(() => Promise.resolve(jsonResponse("{}", 404)));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "NOT_FOUND" });

    stubFetch(() => Promise.resolve(jsonResponse("{}", 422)));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "NOT_FOUND" });

    stubFetch(() => Promise.resolve(jsonResponse("{}", 503)));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "SERVER_ERROR" });
  });

  it("rejects malformed and empty response bodies", async () => {
    stubFetch(() => Promise.resolve(jsonResponse("{not json")));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "INVALID_PROVIDER_RESPONSE" });

    stubFetch(() => Promise.resolve(jsonResponse("")));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "INVALID_PROVIDER_RESPONSE" });
  });

  it("reports a network failure", async () => {
    stubFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(fetchExchangeRate("CNY")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("times out after 10 seconds", async () => {
    vi.useFakeTimers();
    stubFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const promise = fetchExchangeRate("CNY");
    const assertion = expect(promise).rejects.toMatchObject({ code: "TIMEOUT" });
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });

  it("reports an external abort distinctly from a timeout", async () => {
    const controller = new AbortController();
    stubFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const promise = fetchExchangeRate("CNY", controller.signal);
    const assertion = expect(promise).rejects.toMatchObject({ code: "ABORTED" });
    controller.abort();
    await assertion;
  });
});
