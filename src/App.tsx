import { useEffect, useState } from "react";
import { CalculatorPage } from "@/features/calculator/CalculatorPage";
import { QuotationPage } from "@/features/quotation/QuotationPage";
import { QuotationsProvider, useQuotationsContext } from "@/hooks/quotations-context";

type Tab = "calculator" | "quotation";

const TAB_STORAGE_KEY = "import-price-calculator-tab-v1";

export function App() {
  return (
    <QuotationsProvider>
      <AppShell />
    </QuotationsProvider>
  );
}

function AppShell() {
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof localStorage === "undefined") {
      return "calculator";
    }
    const stored = localStorage.getItem(TAB_STORAGE_KEY);
    return stored === "quotation" ? "quotation" : "calculator";
  });

  useEffect(() => {
    localStorage.setItem(TAB_STORAGE_KEY, tab);
  }, [tab]);

  return (
    <main className="app-shell">
      <div className="app-container">
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-icon" aria-hidden="true">
              <span>IP</span>
            </div>
            <div>
              <h1>Import Price Calculator</h1>
              <p>Tính giá, quản lý báo giá và xuất nhập Excel</p>
            </div>
          </div>
          <nav className="tab-nav" aria-label="Trang chính">
            <TabButton active={tab === "calculator"} onClick={() => setTab("calculator")} label="Tính giá" />
            <TabButton
              active={tab === "quotation"}
              onClick={() => setTab("quotation")}
              label="Bảng báo giá"
              count
            />
          </nav>
        </header>

        {tab === "calculator" ? <CalculatorPage /> : <QuotationPage />}
      </div>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: boolean;
}) {
  return (
    <button
      className={`tab-button ${active ? "tab-button-active" : ""}`}
      type="button"
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
      {count === true ? <QuotationCountBadge /> : null}
    </button>
  );
}

function QuotationCountBadge() {
  const { items } = useQuotationsContext();
  if (items.length === 0) {
    return null;
  }
  return <span className="tab-badge">{items.length}</span>;
}
