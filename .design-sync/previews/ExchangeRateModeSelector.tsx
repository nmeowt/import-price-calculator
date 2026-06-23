import * as React from "react";
import { ExchangeRateModeSelector } from "import-price-calculator";

export const Automatic = () => {
  const [mode, setMode] = React.useState<"automatic" | "manual">("automatic");
  return <ExchangeRateModeSelector mode={mode} onChange={setMode} />;
};

export const Manual = () => {
  const [mode, setMode] = React.useState<"automatic" | "manual">("manual");
  return <ExchangeRateModeSelector mode={mode} onChange={setMode} />;
};
