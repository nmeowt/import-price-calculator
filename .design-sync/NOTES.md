# design-sync notes — import-price-calculator

Repo-specific gotchas for future syncs. Read before re-syncing.

## Build setup
- This repo is a **standalone Vite app**, not a published component library. There is
  no library entry and no `.d.ts` tree shipped. The sync uses:
  - `.design-sync/ds-entry.ts` — hand-written entry re-exporting only the DS
    components (NOT `main.tsx`/pages, whose top-level `createRoot().render()` would
    crash the preview bundle). Passed via `--entry`.
  - `componentSrcMap` — drives the component list (since no shipped `.d.ts`).
  - `cfg.buildCmd` emits real declarations into `dist/types` via
    `.design-sync/tsconfig.dts.json`, then `.design-sync/rewrite-dts-aliases.mjs`
    rewrites `@/…` → relative so ts-morph (no tsconfig `paths`) can resolve
    cross-file domain types when extracting props.
  - CSS: raw `src/styles.css` has unprocessed `@tailwind` directives, so `cfg.cssEntry`
    points at the **compiled** stylesheet copied to `dist/ds-styles.css` (from
    `vite build`'s hashed `dist/assets/*.css`).
- `cfg.tsconfig: tsconfig.json` lets esbuild resolve `@/` for the runtime bundle and
  previews. esbuild auto-discovers the repo tsconfig per file for the automatic JSX
  runtime; the react shim handles `react/jsx-runtime`.

## dtsPropsFor
- 9 components declare props as **inline anonymous object types** in the function
  parameter (no named `XxxProps`), which the extractor collapses to
  `[key: string]: unknown`. They have hand-written `cfg.dtsPropsFor` bodies:
  MoneyInput, DecimalInput, PercentageInput, Field, SaveQuotationPanel,
  ConfirmDialog, EditQuotationDialog, QuotationTable, SummaryDashboard.
  AppliedRateInput, FormField, ExchangeRateModeSelector, ExchangeRateStatus,
  ExchangeRateSection extract cleanly (they use named prop types).

## Provider
- `cfg.provider: QuotationsProvider` — SaveQuotationPanel reads its context
  (`useQuotationsContext`). Harmless for all other previews.

## Render check
- 2026-06-24 run: user declined the Playwright/Chromium install, so the build ran
  with `--no-render-check`. **Previews were NOT machine render-verified** this run;
  the user reviews `.review.html` in their own browser instead. A future sync with a
  browser available should drop `--no-render-check` and grade per §4.3.

## Re-sync risks
- `dtsPropsFor` bodies are hand-maintained and duplicate parts of the real source
  types (esp. the inline QuotationItem shape). If a component's props change in
  source, its `dtsPropsFor` entry must be updated by hand — it will NOT auto-track.
- `dist/` is gitignored; `cfg.buildCmd` must run before the converter on every sync
  to regenerate `dist/types` and `dist/ds-styles.css`.
- Previews were authored from source, not from a machine render — re-verify visually
  (or with a browser) after upstream component changes.
