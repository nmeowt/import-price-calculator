import { describe, expect, it } from "vitest";
import { formatExchangeRate, formatIsoDateToVietnamese } from "@/lib/exchange-rate/format-exchange-rate";

describe("formatExchangeRate", () => {
  it.each([
    ["3815.42", "3.815,42"],
    ["3905", "3.905"],
    ["0.00625", "0,00625"],
    ["25000", "25.000"],
    ["1234567.89", "1.234.567,89"],
    ["3815.420", "3.815,42"],
  ])("formats %s as %s without using Number", (input, expected) => {
    expect(formatExchangeRate(input)).toBe(expected);
  });

  it("returns an empty string for empty input", () => {
    expect(formatExchangeRate("")).toBe("");
  });
});

describe("formatIsoDateToVietnamese", () => {
  it("converts a YYYY-MM-DD string to DD/MM/YYYY without timezone shift", () => {
    expect(formatIsoDateToVietnamese("2026-06-12")).toBe("12/06/2026");
    expect(formatIsoDateToVietnamese("2026-01-01")).toBe("01/01/2026");
  });

  it("returns the input unchanged when not an ISO date", () => {
    expect(formatIsoDateToVietnamese("not-a-date")).toBe("not-a-date");
  });
});
