# Import Price Calculator

A single-purpose React/Vite application for computing landed cost, sale price, and projected profit on imported goods. The user interface is in Vietnamese, and all financial calculations are performed through Decimal.js.

The application is a **pure frontend static SPA** — no backend, no API keys, and no environment variables are required to fetch exchange rates. React calls the public API directly from the browser.

## Automated Exchange Rates via Frankfurter v2

Reference exchange rates are loaded directly from the public [Frankfurter v2](https://frankfurter.dev) API — no registration, no keys, and no backend proxy required.

- Base API: `https://api.frankfurter.dev/v2`
- Per-pair endpoint: `https://api.frankfurter.dev/v2/rate/{BASE}/VND`

Examples:

```
https://api.frankfurter.dev/v2/rate/CNY/VND
https://api.frankfurter.dev/v2/rate/USD/VND
https://api.frankfurter.dev/v2/rate/JPY/VND
```

The quote currency is always fixed to `VND`. Supported base currencies are `CNY`, `USD`, `JPY`, `KRW`, `THB`, and `EUR`. The application always uses the per-pair endpoint to minimize response size and never calls the full-rates endpoint.

Requests are issued via the Fetch API with `credentials: "omit"`, send no cookies, and **do not** use `mode: "no-cors"` (the response must be readable). Every request has a 10-second timeout enforced by `AbortController`; stale requests are cancelled when the currency changes, when the user switches to manual entry, when a fresh refresh is triggered, or when the component unmounts.

Sample Frankfurter response:

```json
{
  "date": "2026-06-12",
  "base": "CNY",
  "quote": "VND",
  "rate": 3815.42
}
```

### Why lossless-json is used for the rate response

`rate` is a JSON numeric token. Parsing it with `response.json()` (which delegates to `JSON.parse`) coerces the token into a JavaScript `Number` (binary floating point), losing precision before Decimal.js ever sees the value. The service therefore reads `response.text()` and parses it with [lossless-json](https://github.com/josdejong/lossless-json), extracting the exact textual representation of `rate` and passing it directly to `Decimal`. The application never invokes `Number()`, `parseFloat()`, `parseInt()`, the unary plus operator, or `Decimal.toNumber()` on exchange rates — the test `src/tests/no-native-number.test.ts` guards this invariant.

Internally, the result always stores `rate` as a normalized decimal string:

```ts
type ExchangeRateResult = {
  baseCurrency: "CNY" | "USD" | "JPY" | "KRW" | "THB" | "EUR";
  quoteCurrency: "VND";
  rate: string; // always a string, e.g. "3815.42"
  source: "Frankfurter";
  rateDate: string; // YYYY-MM-DD from the provider
  fetchedAt: string; // ISO timestamp at fetch time
  cached: boolean;
};
```

### Response validation

Every response is validated at runtime before use (never blindly cast as `payload as T`): the body must be an object, `date` must be a valid `YYYY-MM-DD`, `base` must match the requested currency, `quote` must equal `VND`, and `rate` must exist, be convertible to an exact decimal string, be finite, and be greater than zero. The currency must also belong to the allowlist before any URL is constructed — URLs are never built from arbitrary input.

## Client-side caching

Exchange rates are cached in `localStorage` to avoid unnecessary refetches (the provider publishes daily reference rates only).

- Key: `landed-cost-calculator:exchange-rate:{BASE}:VND`, e.g. `landed-cost-calculator:exchange-rate:CNY:VND`.
- TTL: **6 hours**.
- Only the normalized string is stored — never a Decimal instance, an Error, the raw response, or a JavaScript number.

A cache entry is valid only when: the currency pair matches, the rate string is valid and greater than zero, the date is valid, and the current time is earlier than `expiresAt`. Any value read from `localStorage` is re-validated — cached data is never trusted directly, and corrupted entries are removed.

Exchange rates are refetched only when: automatic mode is enabled, the currency changes, the user clicks "Refresh", or the cache expires. Changes to item price, weight, shipping, fees, percentages, or rounding do **not** trigger a refetch.

### Stale cache

An expired cache entry is never displayed as the current rate. If a request fails while a stale entry still exists, the application offers it as a clearly labelled fallback ("This exchange rate has expired and is for reference only."), shows the rate date, and requires the user to explicitly confirm its use; otherwise the application falls back to manual entry.

## Reference rate vs. applied rate

The UI surfaces two distinct values:

- **Reference rate** — the rate returned by Frankfurter.
- **Applied rate** — the rate actually used in calculations.

The applied rate defaults to the reference rate. Users may override it because real-world settlement rates from banks, Alipay agents, or import services often differ. Once overridden, background refreshes do not overwrite the applied rate; the "Use reference rate" button reverts the applied rate to match the reference rate.

## Error handling

The following failure modes are handled with user-friendly Vietnamese messages: lost connectivity, timeout, cancelled requests, HTTP 400/404/422/429/500+, invalid response bodies, invalid currency pairs or rates, and the browser's offline state. When an automatic fetch fails, the application keeps the most recent valid manual rate, switches to manual entry if no valid rate is available, **never** silently sets the rate to zero, and never fabricates or hardcodes a rate. A "Retry" button is always available.

## Running with Bun

Bun is used as the package manager and development runtime; there is no backend for the exchange rate feature.

```bash
bun install
bun run dev
bun run typecheck
bun run lint
bun run test
bun run build
bun run preview
```

Because the application is a static SPA, `bun run build` produces a `dist/` directory deployable to any static HTTPS host — Vercel, Netlify, Cloudflare Pages, GitHub Pages, and so on — with no serverless functions, environment variables, or databases required.

## Why JavaScript Number is not used for money

`Number` is a binary floating-point type, so operations such as `0.1 + 0.2` cannot be represented exactly in decimal. With monetary values, even small errors can distort sale prices, profit margins, or rounding steps. The domain layer and the entire exchange rate pipeline therefore never use `Number`, `parseFloat`, `parseInt`, the unary plus operator, or `toNumber()`.

## Why Decimal.js

Decimal.js represents decimal numbers with configurable precision. The application sets `precision: 40`, `ROUND_HALF_UP`, and disables exponential notation over a wide range to keep results human-readable. All item prices, exchange rates, weights, fees, percentages, profits, and rounding steps go through `Decimal`.

## Why forms store strings

Users may type `3.905`, `3,905`, `2,5`, or `1.234,56`. Coercing these directly into JavaScript numbers loses the separator context and risks rounding errors. React state stores the display string; the parser produces a normalized decimal string; only then does the domain layer receive a `Decimal`.

## How the number parser works

`parseLocalizedDecimal(input, kind)` strips whitespace, NBSP, the `VND`, `₫`, and `đ` symbols, and common currency codes. When both `.` and `,` are present, the right-most separator is the decimal mark. For money and exchange rates, a single separator followed by exactly three digits is interpreted as a thousands separator. For weights and percentages, a single separator is interpreted as the decimal mark. Negative values, scientific notation, `NaN`, `Infinity`, and malformed strings are rejected.

## When rounding happens

The application never rounds intermediate values. The exact sale price is computed in full Decimal precision, and the chosen business rounding mode is applied only at the final step: no rounding, nearest 1,000 VND, round up to 1,000 / 5,000 / 10,000 / 50,000 VND, or a custom step. The UI separately displays the exact sale price, the rounded sale price, and the profit before and after rounding.

## Exchange rate module layout

```
src/
  domain/
    exchange-rate-types.ts        # types + ExchangeRateError + Vietnamese messages
  hooks/
    use-exchange-rate.ts          # cache reads, fetch, stale-request cancellation, deduplication
  services/
    frankfurter-exchange-rate.ts  # direct Frankfurter v2 call via Fetch + lossless-json
  lib/
    exchange-rate/
      exchange-rate-cache.ts      # localStorage cache + validation
      validate-exchange-rate.ts   # runtime response validation + lossless number handling
      format-exchange-rate.ts     # rate and date string formatting without Number
  components/
    ExchangeRateSection.tsx
    ExchangeRateModeSelector.tsx
    ExchangeRateStatus.tsx
    AppliedRateInput.tsx
```

Fetch logic lives outside the presentation layer — the service and the hook are decoupled from the UI. To add a new exchange rate provider, create a new service that returns an `ExchangeRateResult` (with `rate` as a normalized decimal string) and swap the source inside `use-exchange-rate.ts`.
