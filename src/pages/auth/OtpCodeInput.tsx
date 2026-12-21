/**
 * One field for an emailed or texted code. Digits only, pasted text is cleaned,
 * and `autocomplete="one-time-code"` lets Android and iOS offer the code from the
 * notification. A single field (not six boxes) works with every keyboard and
 * screen reader and never fights the browser's autofill.
 */
export function OtpCodeInput({
  id,
  value,
  onChange,
  invalid,
  describedBy,
  maxLength = 10,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  invalid?: boolean;
  describedBy?: string;
  maxLength?: number;
  autoFocus?: boolean;
}) {
  return (
    <input
      id={id}
      className="input otp-input"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="one-time-code"
      enterKeyHint="done"
      maxLength={maxLength}
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus={autoFocus}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      placeholder="••••••"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, maxLength))}
    />
  );
}
