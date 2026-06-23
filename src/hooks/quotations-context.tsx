import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useQuotations } from "@/hooks/use-quotations";
import type { UseQuotationsApi } from "@/hooks/use-quotations";

const QuotationsContext = createContext<UseQuotationsApi | null>(null);

export function QuotationsProvider({ children }: { children: ReactNode }) {
  const api = useQuotations();
  return <QuotationsContext.Provider value={api}>{children}</QuotationsContext.Provider>;
}

export function useQuotationsContext(): UseQuotationsApi {
  const value = useContext(QuotationsContext);
  if (value === null) {
    throw new Error("useQuotationsContext must be used within a QuotationsProvider");
  }
  return value;
}
