import { describe, expect, it } from "vitest";
import { parse } from "lossless-json";
import { ExchangeRateError } from "@/domain/exchange-rate-types";
import { getLosslessNumberString, isValidIsoDate, validateFrankfurterResponse } from "@/lib/exchange-rate/validate-exchange-rate";

function parseBody(raw: string): unknown {
  return parse(raw);
}

describe("getLosslessNumberString", () => {
  it("returns the exact textual token from a lossless number without using Number", () => {
    const payload = parse('{"rate":3815.123456789123456789}') as { rate: unknown };
    expect(getLosslessNumberString(payload.rate)).toBe("3815.123456789123456789");
  });

  it("accepts plain integer and decimal strings", () => {
    expect(getLosslessNumberString("3905")).toBe("3905");
    expect(getLosslessNumberString("0.00625")).toBe("0.00625");
  });

  it("rejects non-numeric, negative, and scientific tokens", () => {
    expect(getLosslessNumberString("abc")).toBeNull();
    expect(getLosslessNumberString("-5")).toBeNull();
    expect(getLosslessNumberString("1e3")).toBeNull();
    expect(getLosslessNumberString(null)).toBeNull();
    expect(getLosslessNumberString(undefined)).toBeNull();
  });
});

describe("isValidIsoDate", () => {
  it("accepts real calendar dates", () => {
    expect(isValidIsoDate("2026-06-12")).toBe(true);
  });

  it("rejects malformed or impossible dates", () => {
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2026-02-31")).toBe(false);
    expect(isValidIsoDate("2026-6-12")).toBe(false);
    expect(isValidIsoDate("12/06/2026")).toBe(false);
    expect(isValidIsoDate(20260612)).toBe(false);
  });
});

describe("validateFrankfurterResponse", () => {
  it("converts the exact rate token into a normalized decimal string", () => {
    const payload = parseBody('{"date":"2026-06-12","base":"CNY","quote":"VND","rate":3815.123456789123456789}');
    const result = validateFrankfurterResponse(payload, "CNY");
    expect(result.rate).toBe("3815.123456789123456789");
    expect(result.rateDate).toBe("2026-06-12");
  });

  it("normalizes integer and trailing-zero rates", () => {
    expect(validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"USD","quote":"VND","rate":25000}'), "USD").rate).toBe("25000");
    expect(validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"USD","quote":"VND","rate":3815.420}'), "USD").rate).toBe("3815.42");
  });

  it("rejects a wrong base currency", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"USD","quote":"VND","rate":1}'), "CNY")).toThrow(ExchangeRateError);
  });

  it("rejects a wrong quote currency", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"CNY","quote":"USD","rate":1}'), "CNY")).toThrow(ExchangeRateError);
  });

  it("rejects a missing rate", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"CNY","quote":"VND"}'), "CNY")).toThrow(ExchangeRateError);
  });

  it("rejects a zero rate", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"CNY","quote":"VND","rate":0}'), "CNY")).toThrow("INVALID_PROVIDER_RATE");
  });

  it("rejects a negative rate", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-06-12","base":"CNY","quote":"VND","rate":-1}'), "CNY")).toThrow(ExchangeRateError);
  });

  it("rejects NaN-like and Infinity-like rate text", () => {
    expect(() => validateFrankfurterResponse({ date: "2026-06-12", base: "CNY", quote: "VND", rate: "NaN" }, "CNY")).toThrow("INVALID_PROVIDER_RATE");
    expect(() => validateFrankfurterResponse({ date: "2026-06-12", base: "CNY", quote: "VND", rate: "Infinity" }, "CNY")).toThrow("INVALID_PROVIDER_RATE");
  });

  it("rejects an invalid date", () => {
    expect(() => validateFrankfurterResponse(parseBody('{"date":"2026-13-40","base":"CNY","quote":"VND","rate":1}'), "CNY")).toThrow(ExchangeRateError);
  });

  it("rejects a non-object body", () => {
    expect(() => validateFrankfurterResponse(null, "CNY")).toThrow("INVALID_PROVIDER_RESPONSE");
    expect(() => validateFrankfurterResponse("nope", "CNY")).toThrow("INVALID_PROVIDER_RESPONSE");
  });
});
