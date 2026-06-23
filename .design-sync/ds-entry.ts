// Design-system entry for /design-sync. Re-exports only the reusable UI
// components (not pages or main.tsx, whose top-level render would crash the
// preview bundle). QuotationsProvider is exported so it can serve as the
// preview provider wrapper (SaveQuotationPanel reads its context).
export { FormField, MoneyInput, DecimalInput, PercentageInput, Field } from "@/components/Field";
export { AppliedRateInput } from "@/components/AppliedRateInput";
export { ExchangeRateModeSelector } from "@/components/ExchangeRateModeSelector";
export { ExchangeRateStatus } from "@/components/ExchangeRateStatus";
export { ExchangeRateSection } from "@/components/ExchangeRateSection";
export { SaveQuotationPanel } from "@/components/SaveQuotationPanel";
export { ConfirmDialog } from "@/components/quotation/ConfirmDialog";
export { EditQuotationDialog } from "@/components/quotation/EditQuotationDialog";
export { QuotationTable } from "@/components/quotation/QuotationTable";
export { SummaryDashboard } from "@/components/quotation/SummaryDashboard";
export { QuotationsProvider } from "@/hooks/quotations-context";
