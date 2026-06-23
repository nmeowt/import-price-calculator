import * as XLSX from "xlsx";
import { isSupportedBaseCurrency, type SupportedCurrency } from "@/domain/currencies";
import { deriveQuotation } from "@/domain/quotation-calculate";
import type { QuotationDraft, QuotationItem } from "@/domain/quotation-types";
import { Decimal } from "@/lib/decimal/decimal-config";
import { parseLocalizedDecimal } from "@/lib/decimal/parse-localized-decimal";

type ExcelRowInput = Record<string, unknown>;

const HEADERS = [
  "Tên sản phẩm",
  "SKU",
  "Nhà cung cấp",
  "Tiền tệ",
  "Giá gốc",
  "Tỷ giá",
  "Khối lượng (kg)",
  "Cước/kg (VND)",
  "VC nội địa",
  "Phí dịch vụ",
  "Phí hải quan",
  "Phí đóng gói",
  "Chi phí khác",
  "Tiền hàng (VND)",
  "Vận chuyển (VND)",
  "Chi phí bổ sung (VND)",
  "Tổng vốn (VND)",
  "Giá bán đề xuất (VND)",
  "Giá bán thực tế (VND)",
  "Lợi nhuận (VND)",
  "Biên LN (%)",
  "Ghi chú",
  "Ngày tạo",
] as const;

const COLUMN_WIDTHS = [22, 16, 18, 8, 12, 10, 12, 14, 14, 14, 14, 14, 14, 16, 16, 18, 16, 20, 20, 18, 12, 28, 18];

export function exportQuotationsToWorkbook(items: QuotationItem[]): XLSX.WorkBook {
  const aoa: (string | number)[][] = [HEADERS.map((value) => value)];
  for (const item of items) {
    aoa.push([
      item.productName,
      item.sku,
      item.supplier,
      item.currency,
      toNumber(item.productPrice),
      toNumber(item.exchangeRate),
      toNumber(item.weightKg),
      toNumber(item.shippingPerKg),
      toNumber(item.domesticShipping),
      toNumber(item.serviceFee),
      toNumber(item.customsFee),
      toNumber(item.packagingFee),
      toNumber(item.otherFee),
      toNumber(item.importCost),
      toNumber(item.shippingCost),
      toNumber(item.additionalFees),
      toNumber(item.totalLandedCost),
      toNumber(item.suggestedSellingPrice),
      toNumber(item.actualSellingPrice),
      toNumber(item.profit),
      toNumber(item.profitMargin),
      item.notes,
      formatDateForExcel(item.createdAt),
    ]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  applyFormatting(worksheet, items.length);
  worksheet["!cols"] = COLUMN_WIDTHS.map((width) => ({ wch: width }));
  worksheet["!freeze"] = { xSplit: 0, ySplit: 1 };
  if (worksheet["!ref"] !== undefined) {
    worksheet["!autofilter"] = { ref: worksheet["!ref"] };
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Bảng báo giá");
  return workbook;
}

export function exportQuotationsToFile(items: QuotationItem[], fileName: string): void {
  const workbook = exportQuotationsToWorkbook(items);
  XLSX.writeFile(workbook, fileName, { bookType: "xlsx" });
}

export function buildExcelTemplate(): XLSX.WorkBook {
  const sample: (string | number)[][] = [
    HEADERS.map((value) => value),
    [
      "Bàn phím Rainy75",
      "RAINY-75",
      "Taobao",
      "CNY",
      399,
      3.9,
      2.5,
      35000,
      0,
      0,
      0,
      0,
      0,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Hàng mẫu",
      "",
    ],
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(sample);
  worksheet["!cols"] = COLUMN_WIDTHS.map((width) => ({ wch: width }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Mẫu nhập");
  return workbook;
}

export function downloadExcelTemplate(fileName = "bang-bao-gia-mau.xlsx"): void {
  XLSX.writeFile(buildExcelTemplate(), fileName, { bookType: "xlsx" });
}

export type ImportError = { row: number; message: string };
export type ImportResult = { drafts: QuotationDraft[]; errors: ImportError[] };

export async function parseExcelFile(file: File): Promise<ImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (sheetName === undefined) {
    return { drafts: [], errors: [{ row: 0, message: "File Excel không có sheet nào" }] };
  }
  const sheet = workbook.Sheets[sheetName];
  if (sheet === undefined) {
    return { drafts: [], errors: [{ row: 0, message: "Không đọc được sheet đầu tiên" }] };
  }
  const rows = XLSX.utils.sheet_to_json<ExcelRowInput>(sheet, { defval: "", raw: true });

  const drafts: QuotationDraft[] = [];
  const errors: ImportError[] = [];

  rows.forEach((row, index) => {
    const lineNumber = index + 2;
    try {
      const draft = rowToDraft(row);
      if (draft !== null) {
        drafts.push(draft);
      }
    } catch (error) {
      errors.push({
        row: lineNumber,
        message: error instanceof Error ? error.message : "Lỗi không xác định",
      });
    }
  });

  return { drafts, errors };
}

function rowToDraft(row: ExcelRowInput): QuotationDraft | null {
  const productName = readString(row, ["Tên sản phẩm", "Product Name", "productName"]).trim();
  const sku = readString(row, ["SKU", "Mã sản phẩm", "sku"]).trim();
  const supplier = readString(row, ["Nhà cung cấp", "Supplier", "supplier"]).trim();
  const notes = readString(row, ["Ghi chú", "Notes", "notes"]).trim();
  const currencyRaw = readString(row, ["Tiền tệ", "Currency", "currency"]).trim().toUpperCase();

  if (productName.length === 0 && sku.length === 0 && supplier.length === 0) {
    return null;
  }

  const currency: SupportedCurrency = isSupportedBaseCurrency(currencyRaw) ? currencyRaw : "CNY";

  const productPrice = readDecimal(row, ["Giá gốc", "Product Price", "productPrice"], "money");
  const exchangeRate = readDecimal(row, ["Tỷ giá", "Exchange Rate", "exchangeRate"], "exchangeRate");
  const weightKg = readDecimal(row, ["Khối lượng (kg)", "Weight", "weightKg"], "weight");
  const shippingPerKg = readDecimal(row, ["Cước/kg (VND)", "Shipping per kg", "shippingPerKg"], "money");
  const domesticShipping = readDecimal(row, ["VC nội địa", "Domestic Shipping", "domesticShipping"], "money", true);
  const serviceFee = readDecimal(row, ["Phí dịch vụ", "Service Fee", "serviceFee"], "money", true);
  const customsFee = readDecimal(row, ["Phí hải quan", "Customs Fee", "customsFee"], "money", true);
  const packagingFee = readDecimal(row, ["Phí đóng gói", "Packaging Fee", "packagingFee"], "money", true);
  const otherFee = readDecimal(row, ["Chi phí khác", "Other Fee", "otherFee"], "money", true);
  const actualSellingOverride = readOptionalDecimal(row, ["Giá bán thực tế (VND)", "Actual Selling Price", "actualSellingPrice"]);

  const derived = deriveQuotation({
    productPrice,
    exchangeRate,
    weightKg,
    shippingPerKg,
    domesticShipping,
    serviceFee,
    customsFee,
    packagingFee,
    otherFee,
    pricing: {
      mode: "costPercentage",
      costPercentage: new Decimal("70"),
      rounding: { type: "nearest", step: new Decimal("1000") },
    },
    ...(actualSellingOverride !== null ? { actualSellingPriceOverride: actualSellingOverride } : {}),
  });

  return {
    productName: productName.length > 0 ? productName : "Sản phẩm không tên",
    sku,
    supplier,
    notes,
    currency,
    productPrice: productPrice.toFixed(),
    exchangeRate: exchangeRate.toFixed(),
    weightKg: weightKg.toFixed(),
    shippingPerKg: shippingPerKg.toFixed(),
    domesticShipping: domesticShipping.toFixed(),
    serviceFee: serviceFee.toFixed(),
    customsFee: customsFee.toFixed(),
    packagingFee: packagingFee.toFixed(),
    otherFee: otherFee.toFixed(),
    importCost: derived.importCost.toFixed(),
    shippingCost: derived.shippingCost.toFixed(),
    additionalFees: derived.additionalFees.toFixed(),
    totalLandedCost: derived.totalLandedCost.toFixed(),
    suggestedSellingPrice: derived.suggestedSellingPrice.toFixed(),
    actualSellingPrice: derived.actualSellingPrice.toFixed(),
    profit: derived.profit.toFixed(),
    profitMargin: derived.profitMargin.toFixed(),
  };
}

function readString(row: ExcelRowInput, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof value === "string") {
      return value;
    }
    if (typeof value === "number") {
      return String(value);
    }
  }
  return "";
}

function readDecimal(row: ExcelRowInput, keys: string[], kind: "money" | "exchangeRate" | "weight", optional = false): Decimal {
  for (const key of keys) {
    const value = row[key];
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (typeof value === "number") {
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`Giá trị "${key}" không hợp lệ`);
      }
      return new Decimal(value);
    }
    if (typeof value === "string") {
      const parsed = parseLocalizedDecimal(value, kind);
      if (!parsed.success) {
        throw new Error(`Giá trị "${key}" không hợp lệ: ${parsed.error}`);
      }
      return parsed.value;
    }
  }
  if (optional) {
    return new Decimal(0);
  }
  throw new Error(`Thiếu cột bắt buộc: ${keys[0] ?? "(không tên)"}`);
}

function readOptionalDecimal(row: ExcelRowInput, keys: string[]): Decimal | null {
  for (const key of keys) {
    const value = row[key];
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return new Decimal(value);
    }
    if (typeof value === "string") {
      const parsed = parseLocalizedDecimal(value, "money");
      if (parsed.success && parsed.value.gt(0)) {
        return parsed.value;
      }
    }
  }
  return null;
}

function toNumber(stored: string): number {
  if (stored.length === 0) {
    return 0;
  }
  try {
    const value = new Decimal(stored);
    return Number.parseFloat(value.toFixed(6));
  } catch {
    return 0;
  }
}

function formatDateForExcel(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN");
  } catch {
    return iso;
  }
}

function applyFormatting(sheet: XLSX.WorkSheet, rowCount: number): void {
  if (rowCount === 0) {
    return;
  }
  const currencyFormat = "#,##0";
  const percentageFormat = "0.00";
  const decimalFormat = "#,##0.0000";
  const currencyColumnIndexes = [4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  const decimalColumnIndexes = [5, 6];

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const sheetRow = rowIndex + 2;
    for (const colIndex of currencyColumnIndexes) {
      applyNumberFormat(sheet, sheetRow - 1, colIndex, currencyFormat);
    }
    for (const colIndex of decimalColumnIndexes) {
      applyNumberFormat(sheet, sheetRow - 1, colIndex, decimalFormat);
    }
    applyNumberFormat(sheet, sheetRow - 1, 20, percentageFormat);
  }
}

function applyNumberFormat(sheet: XLSX.WorkSheet, row: number, col: number, format: string): void {
  const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
  const cell = sheet[cellRef] as XLSX.CellObject | undefined;
  if (cell !== undefined && typeof cell.v === "number") {
    cell.t = "n";
    cell.z = format;
  }
}
