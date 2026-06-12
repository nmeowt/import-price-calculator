import { describe, expect, it } from "vitest";
import { Decimal } from "@/lib/decimal/decimal-config";
import { applyRounding } from "@/lib/decimal/rounding";

describe("applyRounding", () => {
  it("rounds to nearest 1,000", () => {
    expect(applyRounding(new Decimal("2350499"), { type: "nearest", step: new Decimal("1000") }).equals("2350000")).toBe(true);
    expect(applyRounding(new Decimal("2350500"), { type: "nearest", step: new Decimal("1000") }).equals("2351000")).toBe(true);
  });

  it.each([
    ["2350000", "1000", "2350000"],
    ["2350001", "1000", "2351000"],
    ["2350001", "5000", "2355000"],
    ["2350001", "10000", "2360000"],
    ["2350001", "50000", "2400000"],
    ["12.25", "0.5", "12.5"],
  ])("rounds %s up to %s", (value, step, expected) => {
    expect(applyRounding(new Decimal(value), { type: "up", step: new Decimal(step) }).equals(expected)).toBe(true);
  });

  it("rejects invalid custom step", () => {
    expect(() => applyRounding(new Decimal("100"), { type: "up", step: new Decimal("0") })).toThrow("Bước làm tròn");
  });
});
