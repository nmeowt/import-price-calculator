import { useEffect, useState } from "react";

const DARK_MODE_STORAGE_KEY = "import-price-calculator-dark";

export function useDarkMode(): { darkMode: boolean; toggle: () => void } {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof localStorage === "undefined") {
      return false;
    }
    const stored = localStorage.getItem(DARK_MODE_STORAGE_KEY);
    if (stored !== null) {
      return stored === "true";
    }
    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem(DARK_MODE_STORAGE_KEY, darkMode ? "true" : "false");
  }, [darkMode]);

  return { darkMode, toggle: () => setDarkMode((current) => !current) };
}
