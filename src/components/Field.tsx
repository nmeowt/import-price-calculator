import { useId, useRef } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { Decimal } from "@/lib/decimal/decimal-config";
import { formatDecimal } from "@/lib/decimal/format-decimal";
import { parseLocalizedDecimal } from "@/lib/decimal/parse-localized-decimal";
import type { DecimalKind } from "@/lib/decimal/parse-localized-decimal";

type FormFieldProps = {
  id: string;
  label: string;
  children: ReactNode;
  error?: string | undefined;
  helper?: string | undefined;
};

type FormattedInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "type"> & {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  helper?: string | undefined;
  suffix?: ReactNode;
  kind: DecimalKind;
  formatMode: "integer" | "decimal";
  clearable?: boolean;
};

export function FormField({ id, label, children, error, helper }: FormFieldProps) {
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;

  return (
    <div className="field-shell">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      <div className="min-h-[1.25rem]">
        {error === undefined ? (
          helper === undefined ? null : (
            <p id={helperId} className="field-helper">
              {helper}
            </p>
          )
        ) : (
          <p id={errorId} className="field-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export function MoneyInput({ allowDecimal, ...props }: Omit<FormattedInputProps, "kind" | "formatMode"> & { allowDecimal?: boolean }) {
  return <FormattedInput {...props} kind="money" formatMode={allowDecimal === true ? "decimal" : "integer"} />;
}

export function DecimalInput(props: Omit<FormattedInputProps, "kind" | "formatMode"> & { kind?: "exchangeRate" | "weight" }) {
  return <FormattedInput {...props} kind={props.kind ?? "weight"} formatMode="decimal" />;
}

export function PercentageInput(props: Omit<FormattedInputProps, "kind" | "formatMode">) {
  return <FormattedInput {...props} kind="percentage" formatMode="decimal" />;
}

export function Field(props: Omit<FormattedInputProps, "kind" | "formatMode">) {
  return <DecimalInput {...props} />;
}

function FormattedInput({
  id,
  label,
  value,
  onChange,
  error,
  helper,
  suffix,
  kind,
  formatMode,
  clearable = true,
  inputMode = "decimal",
  ...inputProps
}: FormattedInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fallbackId = useId();
  const inputId = id || fallbackId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const describedBy = [error === undefined ? undefined : errorId, helper === undefined ? undefined : helperId, inputProps["aria-describedby"]]
    .filter(Boolean)
    .join(" ");

  function handleChange(nextText: string, caretPosition: number | null) {
    const digitsBeforeCaret = countDigits(nextText.slice(0, caretPosition ?? nextText.length));
    const formatted = formatEditableValue(nextText, formatMode);
    onChange(formatted);
    window.requestAnimationFrame(() => {
      const input = inputRef.current;
      if (input === null || document.activeElement !== input) {
        return;
      }
      const nextCaret = caretForDigitCount(formatted, digitsBeforeCaret);
      input.setSelectionRange(nextCaret, nextCaret);
    });
  }

  function handleBlur() {
    const parsed = parseLocalizedDecimal(value, kind);
    if (!parsed.success) {
      inputProps.onBlur?.({} as React.FocusEvent<HTMLInputElement>);
      return;
    }
    onChange(formatFinalValue(parsed.value, formatMode));
  }

  function clearInput() {
    onChange("");
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  return (
    <FormField id={inputId} label={label} error={error} helper={helper}>
      <div className={`input-frame ${error === undefined ? "" : "input-frame-error"}`}>
        <input
          {...inputProps}
          ref={inputRef}
          id={inputId}
          className="formatted-input"
          type="text"
          inputMode={inputMode}
          value={value}
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={describedBy.length > 0 ? describedBy : undefined}
          onBlur={handleBlur}
          onChange={(event) => handleChange(event.target.value, event.target.selectionStart)}
        />
        {clearable && value.length > 0 ? (
          <button className="clear-button" type="button" aria-label={`Xóa ${label}`} onClick={clearInput}>
            ×
          </button>
        ) : null}
        {suffix === undefined ? null : <span className="input-suffix">{suffix}</span>}
      </div>
    </FormField>
  );
}

function formatEditableValue(value: string, mode: "integer" | "decimal"): string {
  const cleaned = value
    .replace(/[^\d.,]/gu, "")
    .replace(/^0+(?=\d)/u, "");

  if (mode === "integer") {
    return groupDigits(cleaned.replace(/\D/gu, ""));
  }

  const { integerDigits, decimalDigits, hasDecimal } = splitEditableDecimal(cleaned);
  const integerPart = groupDigits(integerDigits.replace(/^0+(?=\d)/u, ""));
  if (!hasDecimal) {
    return integerPart;
  }
  return `${integerPart},${decimalDigits}`;
}

function splitEditableDecimal(value: string): { integerDigits: string; decimalDigits: string; hasDecimal: boolean } {
  const lastDot = value.lastIndexOf(".");
  const lastComma = value.lastIndexOf(",");
  const separatorIndex = Math.max(lastDot, lastComma);
  if (separatorIndex === -1) {
    return { integerDigits: value.replace(/\D/gu, ""), decimalDigits: "", hasDecimal: false };
  }

  const left = value.slice(0, separatorIndex).replace(/\D/gu, "");
  const right = value.slice(separatorIndex + 1).replace(/\D/gu, "");
  const hasSingleSeparator = countSeparators(value) === 1;

  if (hasSingleSeparator && right.length === 3 && left.length <= 3) {
    return { integerDigits: `${left}${right}`, decimalDigits: "", hasDecimal: false };
  }

  return { integerDigits: left, decimalDigits: right, hasDecimal: true };
}

function formatFinalValue(value: Decimal, mode: "integer" | "decimal"): string {
  if (mode === "integer") {
    return groupDigits(value.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed());
  }
  return formatDecimal(value, 6);
}

function groupDigits(value: string): string {
  const digits = value.replace(/\D/gu, "");
  if (digits.length === 0) {
    return "";
  }
  return digits.replace(/\B(?=(\d{3})+(?!\d))/gu, ".");
}

function countDigits(value: string): number {
  return (value.match(/\d/gu) ?? []).length;
}

function countSeparators(value: string): number {
  return (value.match(/[.,]/gu) ?? []).length;
}

function caretForDigitCount(value: string, digitCount: number): number {
  if (digitCount <= 0) {
    return 0;
  }
  let seen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/u.test(value[index] ?? "")) {
      seen += 1;
    }
    if (seen >= digitCount) {
      return index + 1;
    }
  }
  return value.length;
}
