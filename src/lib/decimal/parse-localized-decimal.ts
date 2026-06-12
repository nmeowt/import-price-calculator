import { Decimal } from "@/lib/decimal/decimal-config";

export type DecimalKind = "money" | "exchangeRate" | "weight" | "percentage";

export type DecimalParseResult =
  | {
      success: true;
      normalized: string;
      value: Decimal;
    }
  | {
      success: false;
      error: string;
    };

const CURRENCY_TEXT_PATTERN = /(vnd|đ|₫|cny|usd|jpy|krw|thb|eur)/giu;
const VALID_CHARS_PATTERN = /^[0-9.,-]+$/u;

export function parseLocalizedDecimal(input: string, kind: DecimalKind): DecimalParseResult {
  const cleaned = input
    .trim()
    .replace(/\s|\u00a0/gu, "")
    .replace(CURRENCY_TEXT_PATTERN, "");

  if (cleaned.length === 0) {
    return { success: false, error: "Vui lòng nhập một số hợp lệ" };
  }

  if (cleaned.includes("-")) {
    return { success: false, error: "Giá trị không được âm" };
  }

  if (!VALID_CHARS_PATTERN.test(cleaned) || /e|nan|infinity/iu.test(cleaned)) {
    return { success: false, error: errorForKind(kind) };
  }

  if (cleaned.includes("..") || cleaned.includes(",,")) {
    return { success: false, error: "Không thể xác định dấu phân cách" };
  }

  const normalized = normalizeSeparators(cleaned, kind);
  if (normalized === null || !/^\d+(?:\.\d+)?$/u.test(normalized)) {
    return { success: false, error: "Không thể xác định dấu phân cách" };
  }

  try {
    const value = new Decimal(normalized);
    if (!value.isFinite() || value.isNegative()) {
      return { success: false, error: errorForKind(kind) };
    }
    return { success: true, normalized, value };
  } catch {
    return { success: false, error: errorForKind(kind) };
  }
}

function normalizeSeparators(value: string, kind: DecimalKind): string | null {
  const dotCount = countChar(value, ".");
  const commaCount = countChar(value, ",");

  if (dotCount > 0 && commaCount > 0) {
    const decimalSeparator = value.lastIndexOf(".") > value.lastIndexOf(",") ? "." : ",";
    const groupingSeparator = decimalSeparator === "." ? "," : ".";
    if (!groupedIntegerLooksValid(value, groupingSeparator, decimalSeparator)) {
      return null;
    }
    return value.replaceAll(groupingSeparator, "").replace(decimalSeparator, ".");
  }

  const separator = dotCount > 0 ? "." : commaCount > 0 ? "," : null;
  if (separator === null) {
    return value;
  }

  const separatorCount = separator === "." ? dotCount : commaCount;
  if (separatorCount > 1) {
    return groupedIntegerLooksValid(value, separator, null) ? value.replaceAll(separator, "") : null;
  }

  const [left, right] = value.split(separator);
  if (left === undefined || right === undefined || left.length === 0 || right.length === 0) {
    return null;
  }

  if ((kind === "money" || kind === "exchangeRate") && right.length === 3 && /^\d{1,3}$/u.test(left)) {
    return `${left}${right}`;
  }

  return `${left}.${right}`;
}

function groupedIntegerLooksValid(value: string, groupingSeparator: string, decimalSeparator: string | null): boolean {
  const integerPart = decimalSeparator === null ? value : value.slice(0, value.lastIndexOf(decimalSeparator));
  const decimalPart = decimalSeparator === null ? "" : value.slice(value.lastIndexOf(decimalSeparator) + 1);
  if (integerPart.length === 0 || (decimalSeparator !== null && decimalPart.length === 0)) {
    return false;
  }

  const groups = integerPart.split(groupingSeparator);
  const firstGroup = groups[0];
  if (firstGroup === undefined || firstGroup.length < 1 || firstGroup.length > 3) {
    return false;
  }

  return groups.every((group, index) => (index === 0 ? /^\d{1,3}$/u.test(group) : /^\d{3}$/u.test(group)));
}

function countChar(value: string, char: "." | ","): number {
  return value.split(char).length - 1;
}

function errorForKind(kind: DecimalKind): string {
  if (kind === "exchangeRate") {
    return "Tỷ giá không hợp lệ";
  }
  return "Vui lòng nhập một số hợp lệ";
}
