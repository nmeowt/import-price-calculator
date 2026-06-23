import * as React from "react";
import { ExchangeRateSection } from "import-price-calculator";

const base = {
  currency: "CNY" as const,
  status: "success" as const,
  marketRate: "3650.5",
  rateDate: "2026-06-23",
  fetchedAt: "2026-06-24T08:15:00.000Z",
  cached: false,
  errorMessage: null,
  staleRate: null,
  manuallyOverridden: false,
  onRefresh: () => {},
  onUseMarketRate: () => {},
  onUseStaleRate: () => {},
};

export const Automatic = () => {
  const [mode, setMode] = React.useState<"automatic" | "manual">("automatic");
  const [rate, setRate] = React.useState("3.650,500000");
  return (
    <ExchangeRateSection
      {...base}
      mode={mode}
      onModeChange={setMode}
      appliedRate={rate}
      onAppliedRateChange={setRate}
    />
  );
};

export const Manual = () => {
  const [mode, setMode] = React.useState<"automatic" | "manual">("manual");
  const [rate, setRate] = React.useState("3.700,000000");
  return (
    <ExchangeRateSection
      {...base}
      mode={mode}
      onModeChange={setMode}
      manuallyOverridden
      appliedRate={rate}
      onAppliedRateChange={setRate}
    />
  );
};
