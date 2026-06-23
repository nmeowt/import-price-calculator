# Import Price Calculator — design system conventions

A Vietnamese import-cost / quotation toolkit. Components are presentational and
**controlled** (you own `value`/state and pass `onChange`). UI text is Vietnamese
— keep new copy Vietnamese to match.

## Setup & wrapping
- **Load `styles.css`** — it `@import`s `_ds_bundle.css` (all component styles) plus
  the design tokens and the Inter web font. Without it everything renders unstyled.
- **No theme/provider is needed for styling.** The one exception is
  **`SaveQuotationPanel`**, which reads quotation data context — wrap it (or the
  subtree containing it) in **`QuotationsProvider`**. Every other component renders
  standalone.
- **Dark mode**: add the class **`dark`** to any ancestor (e.g. `<html class="dark">`).
  All tokens have light/dark values; nothing else to configure.

## Styling idiom — semantic classes + CSS variable tokens
This DS does **not** use utility classes. Components apply their own semantic class
names; for your own layout/glue, compose the DS's classes and reference its tokens
via `var(--*)`. Do **not** invent ad-hoc colors/spacing or add Tailwind utilities —
use the vocabulary below so your screens match the components.

Class families (real names, from `styles.css`):
| Purpose | Classes |
|---|---|
| Page / layout | `app-shell`, `app-container`, `app-header`, `calculator-layout`, `calculator-section`, `form-column`, `result-column`, `section-heading`, `section-body`, `field-grid`, `field-grid-three` |
| Buttons | `primary-button`, `secondary-button`, `ghost-button`, `danger-button`, `icon-button`, `compact-button` |
| Inputs | `plain-input`, `input-frame`, `field-shell`, `field-label`, `field-helper`, `field-error` |
| Surfaces | `result-card`, `result-hero`, `breakdown-card`, `mini-result`, `save-panel` |
| Quotation | `quotation-toolbar`, `dashboard`, `dashboard-tile`, `quotation-table`, `tab-nav`, `tab-button`, `modal-backdrop`, `modal-card` |
| Controls | `segment-button`, `rounding-pill` |

Token CSS variables (use these, not literals):
`--bg --surface --surface-soft --surface-strong --text --muted --border
--border-strong --primary --primary-dark --primary-soft --success --danger
--warning --shadow --radius-card --radius-control`

## Where the truth lives
Read **`styles.css`** + **`_ds_bundle.css`** for the full class/token catalog, and each
component's **`<Name>.d.ts`** (props) and **`<Name>.prompt.md`** (usage) before composing.

## Idiomatic build snippet
```tsx
// A controlled money field inside a DS section. Wrap with QuotationsProvider only
// if the subtree also renders SaveQuotationPanel.
const [price, setPrice] = React.useState("250.000");
<section className="calculator-section">
  <div className="section-heading"><h2>Thông tin sản phẩm</h2></div>
  <div className="field-grid">
    <MoneyInput id="price" label="Giá gốc" value={price} onChange={setPrice} suffix="VND" />
  </div>
  <button className="primary-button" type="button">Tính giá bán</button>
</section>
```
Money/decimal inputs expect a **pre-formatted display string** (thousands grouped
with `.`); keep `value` in the string the component hands back via `onChange`.
