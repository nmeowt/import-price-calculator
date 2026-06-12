import { DecimalInput } from "@/components/Field";
import type { SupportedCurrency } from "@/domain/currencies";

type AppliedRateInputProps = {
  currency: SupportedCurrency;
  value: string;
  error?: string | undefined;
  label: string;
  onChange: (value: string) => void;
};

/**
 * Editable applied-rate field. The editable value never contains currency
 * symbols — the "1 {currency} =" context and the "VND" unit are rendered
 * outside the input itself.
 */
export function AppliedRateInput({ currency, value, error, label, onChange }: AppliedRateInputProps) {
  return (
    <div className="applied-rate-input">
      <span className="applied-rate-prefix" aria-hidden="true">
        1 {currency} =
      </span>
      <DecimalInput id="applied-exchange-rate" label={label} value={value} error={error} suffix="VND" kind="exchangeRate" onChange={onChange} />
    </div>
  );
}
