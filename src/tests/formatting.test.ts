import { describe, expect, it } from "vitest";
import { Decimal } from "@/lib/decimal/decimal-config";
import { formatVND } from "@/lib/decimal/format-vnd";

describe("formatVND", () => {
  it("formats VND with Vietnamese grouping", () => {
    expect(formatVND(new Decimal("2350850"))).toBe("2.350.850 ₫");
  });

  it("formats large values exactly", () => {
    expect(formatVND(new Decimal("900719925474099312345678"))).toContain("900.719.925.474.099.312.345.678");
  });
});
