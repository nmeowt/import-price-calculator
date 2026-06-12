import { beforeEach, describe, expect, it } from "vitest";
import type { CachedExchangeRate } from "@/domain/exchange-rate-types";
import { CACHE_TTL_MS, cacheKey, readCache, removeCache, writeCache } from "@/lib/exchange-rate/exchange-rate-cache";

function makeEntry(overrides: Partial<CachedExchangeRate> = {}): CachedExchangeRate {
  return {
    baseCurrency: "CNY",
    quoteCurrency: "VND",
    rate: "3815.42",
    rateDate: "2026-06-12",
    fetchedAt: "2026-06-12T10:30:00.000Z",
    expiresAt: "2026-06-12T16:30:00.000Z",
    source: "Frankfurter",
    ...overrides,
  };
}

describe("exchange-rate cache", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("uses a fresh cache entry", () => {
    writeCache(makeEntry());
    const read = readCache("CNY", new Date("2026-06-12T11:00:00.000Z"));
    expect(read.state).toBe("fresh");
    if (read.state === "fresh") {
      expect(read.entry.rate).toBe("3815.42");
    }
  });

  it("does not present an expired entry as current", () => {
    writeCache(makeEntry({ expiresAt: "2026-06-12T11:00:00.000Z" }));
    const read = readCache("CNY", new Date("2026-06-12T12:00:00.000Z"));
    expect(read.state).toBe("stale");
  });

  it("removes and rejects an entry with an invalid rate", () => {
    localStorage.setItem(cacheKey("CNY"), JSON.stringify(makeEntry({ rate: "abc" })));
    const read = readCache("CNY", new Date("2026-06-12T11:00:00.000Z"));
    expect(read.state).toBe("missing");
    expect(localStorage.getItem(cacheKey("CNY"))).toBeNull();
  });

  it("rejects a non-positive cached rate", () => {
    localStorage.setItem(cacheKey("CNY"), JSON.stringify(makeEntry({ rate: "0" })));
    expect(readCache("CNY", new Date("2026-06-12T11:00:00.000Z")).state).toBe("missing");
  });

  it("rejects an entry whose currency does not match the key", () => {
    localStorage.setItem(cacheKey("CNY"), JSON.stringify(makeEntry({ baseCurrency: "USD" })));
    expect(readCache("CNY", new Date("2026-06-12T11:00:00.000Z")).state).toBe("missing");
  });

  it("uses different keys for different currencies", () => {
    expect(cacheKey("CNY")).toBe("landed-cost-calculator:exchange-rate:CNY:VND");
    expect(cacheKey("USD")).toBe("landed-cost-calculator:exchange-rate:USD:VND");
    writeCache(makeEntry({ baseCurrency: "CNY", rate: "3815.42" }));
    writeCache(makeEntry({ baseCurrency: "USD", rate: "25000", rateDate: "2026-06-12" }));
    const cny = readCache("CNY", new Date("2026-06-12T11:00:00.000Z"));
    const usd = readCache("USD", new Date("2026-06-12T11:00:00.000Z"));
    expect(cny.state === "fresh" && cny.entry.rate).toBe("3815.42");
    expect(usd.state === "fresh" && usd.entry.rate).toBe("25000");
  });

  it("stores only normalized strings", () => {
    writeCache(makeEntry());
    const raw = localStorage.getItem(cacheKey("CNY"));
    expect(raw).not.toBeNull();
    const stored = JSON.parse(raw ?? "{}") as Record<string, unknown>;
    expect(typeof stored.rate).toBe("string");
    expect(stored.rate).toBe("3815.42");
  });

  it("removes an entry on demand", () => {
    writeCache(makeEntry());
    removeCache("CNY");
    expect(localStorage.getItem(cacheKey("CNY"))).toBeNull();
  });

  it("exposes a six-hour TTL", () => {
    expect(CACHE_TTL_MS).toBe(6 * 60 * 60 * 1000);
  });
});
