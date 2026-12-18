import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useGlide } from '../../components/motion';

/**
 * Job seeker / employer choice as two large tiles with a raised plate that glides
 * to the selected one. A radio group: arrow keys move between the two.
 */
export function AccountTypeSwitch<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; title: string; text: string; icon: ReactNode }[];
  onChange: (value: T) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const glide = useGlide(ref, '[aria-checked="true"]', value);
  return (
    <div ref={ref} className="acct-switch" role="radiogroup" aria-label="Account type">
      {glide && (
        <span className="acct-plate" aria-hidden="true" style={{ '--acct-x': `${glide.x}px`, '--acct-w': `${glide.w}px` } as CSSProperties} />
      )}
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          className="acct-option"
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault();
              const next = options[(i + 1) % options.length];
              onChange(next.value);
              ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[(i + 1) % options.length]?.focus();
            }
          }}
        >
          <span className="acct-icon" aria-hidden="true">{o.icon}</span>
          <span className="acct-title">{o.title}</span>
          <span className="acct-text">{o.text}</span>
        </button>
      ))}
    </div>
  );
}
