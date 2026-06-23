import { useCallback, useEffect, useState } from "react";
import { isSupportedBaseCurrency } from "@/domain/currencies";
import type { QuotationDraft, QuotationItem } from "@/domain/quotation-types";

const STORAGE_KEY = "import-price-calculator-quotations-v1";

export type UseQuotationsApi = {
  items: QuotationItem[];
  add: (draft: QuotationDraft) => QuotationItem;
  update: (id: string, patch: Partial<QuotationDraft>) => void;
  remove: (id: string) => void;
  removeMany: (ids: string[]) => void;
  duplicate: (id: string) => QuotationItem | null;
  replaceAll: (items: QuotationItem[]) => void;
  addMany: (drafts: QuotationDraft[]) => QuotationItem[];
};

export function useQuotations(): UseQuotationsApi {
  const [items, setItems] = useState<QuotationItem[]>(() => loadItems());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors – data remains in memory for this session.
    }
  }, [items]);

  const add = useCallback((draft: QuotationDraft): QuotationItem => {
    const item = makeItem(draft);
    setItems((current) => [item, ...current]);
    return item;
  }, []);

  const addMany = useCallback((drafts: QuotationDraft[]): QuotationItem[] => {
    const created = drafts.map((draft) => makeItem(draft));
    setItems((current) => [...created, ...current]);
    return created;
  }, []);

  const update = useCallback((id: string, patch: Partial<QuotationDraft>) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: nowIso() } : item,
      ),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const removeMany = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    setItems((current) => current.filter((item) => !idSet.has(item.id)));
  }, []);

  const duplicate = useCallback((id: string): QuotationItem | null => {
    let cloned: QuotationItem | null = null;
    setItems((current) => {
      const source = current.find((item) => item.id === id);
      if (source === undefined) {
        return current;
      }
      // makeItem assigns a fresh id and timestamps, so the source's own
      // id/createdAt/updatedAt spread here are intentionally overwritten.
      cloned = makeItem({ ...source, productName: `${source.productName} (sao chép)` });
      return [cloned, ...current];
    });
    return cloned;
  }, []);

  const replaceAll = useCallback((next: QuotationItem[]) => {
    setItems(next);
  }, []);

  return { items, add, addMany, update, remove, removeMany, duplicate, replaceAll };
}

function makeItem(draft: QuotationDraft): QuotationItem {
  const stamp = nowIso();
  return { ...draft, id: makeId(), createdAt: stamp, updatedAt: stamp };
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function loadItems(): QuotationItem[] {
  if (typeof localStorage === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isQuotationItem);
  } catch {
    return [];
  }
}

function isQuotationItem(value: unknown): value is QuotationItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.productName === "string" &&
    typeof v.currency === "string" &&
    isSupportedBaseCurrency(v.currency) &&
    typeof v.totalLandedCost === "string" &&
    typeof v.createdAt === "string"
  );
}
