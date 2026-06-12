import { describe, expect, it } from "vitest";
import calculationSource from "@/domain/calculate-price.ts?raw";
import serviceSource from "@/services/frankfurter-exchange-rate.ts?raw";
import validateSource from "@/lib/exchange-rate/validate-exchange-rate.ts?raw";
import cacheSource from "@/lib/exchange-rate/exchange-rate-cache.ts?raw";
import formatSource from "@/lib/exchange-rate/format-exchange-rate.ts?raw";
import hookSource from "@/hooks/use-exchange-rate.ts?raw";

describe("calculation domain source", () => {
  it("does not use native Number parsing or toNumber conversion", () => {
    expect(calculationSource).not.toMatch(/\bNumber\s*\(/u);
    expect(calculationSource).not.toMatch(/\bparseFloat\s*\(/u);
    expect(calculationSource).not.toMatch(/\bparseInt\s*\(/u);
    expect(calculationSource).not.toMatch(/\.toNumber\s*\(/u);
    expect(calculationSource).not.toMatch(/\+\s*[A-Za-z_$][\w$]*/u);
  });
});

describe("exchange-rate sources never coerce rates through Number", () => {
  const sources: [string, string][] = [
    ["frankfurter-exchange-rate", serviceSource],
    ["validate-exchange-rate", validateSource],
    ["exchange-rate-cache", cacheSource],
    ["format-exchange-rate", formatSource],
    ["use-exchange-rate", hookSource],
  ];

  it.each(sources)("%s avoids Number()/parseFloat/parseInt/toNumber/Math rounding/unary plus", (_name, source) => {
    // `Number(` coercion — `Number.isNaN(...)` (with the dot) is allowed.
    expect(source).not.toMatch(/\bNumber\s*\(/u);
    expect(source).not.toMatch(/\bparseFloat\s*\(/u);
    expect(source).not.toMatch(/\bparseInt\s*\(/u);
    expect(source).not.toMatch(/\.toNumber\s*\(/u);
    expect(source).not.toMatch(/\bMath\.(?:round|ceil|floor)\s*\(/u);
    // Unary plus coercion such as `+value` or `+payload.rate` (no space before
    // the operand); binary addition like `a + b` is permitted.
    expect(source).not.toMatch(/(?<![\w)\]])\+(?=[A-Za-z_$\d"'`(])/u);
  });
});
