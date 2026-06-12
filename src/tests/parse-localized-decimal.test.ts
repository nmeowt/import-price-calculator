import { describe, expect, it } from "vitest";
import { parseLocalizedDecimal } from "@/lib/decimal/parse-localized-decimal";

describe("parseLocalizedDecimal", () => {
  it.each([
    ["3.905", "exchangeRate", "3905"],
    ["3,905", "exchangeRate", "3905"],
    ["2.5", "weight", "2.5"],
    ["2,5", "weight", "2.5"],
    ["1.234,56", "money", "1234.56"],
    ["1,234.56", "money", "1234.56"],
    [" 1 558 095 ₫ ", "money", "1558095"],
    ["35.000 VND", "money", "35000"],
  ] as const)("parses %s as %s", (input, kind, normalized) => {
    const result = parseLocalizedDecimal(input, kind);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.normalized).toBe(normalized);
    }
  });

  it.each(["1..2", "1,,2", "1.2.3,4.5", "abc", "Infinity", "NaN", "--100", "10e500", "-10", ""])(
    "rejects %s",
    (input) => {
      const result = parseLocalizedDecimal(input, "money");
      expect(result.success).toBe(false);
    },
  );
});
