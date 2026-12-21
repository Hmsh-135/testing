import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { filterOptions, foldText } from '../lib/locations';

interface ComboboxProps {
  id: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  invalid?: boolean;
  /** Accept text that is not in the list (used when a country has no region list). */
  allowCustom?: boolean;
  /** Shown in the list when nothing matches. */
  emptyText?: string;
  autoComplete?: string;
  describedBy?: string;
}

/**
 * Searchable dropdown (WAI-ARIA 1.2 combobox with a listbox popup).
 * Type to filter, arrow keys to move, Enter to choose, Escape to close. On phones
 * the list is large and touch-friendly and the field never zooms the page.
 * When `allowCustom` is off, leaving the field with text that is not an option
 * restores the last valid choice, so only listed values are ever saved.
 */
export function Combobox({
  id,
  value,
  options,
  onChange,
  placeholder,
  disabled,
  loading,
  invalid,
  allowCustom = false,
  emptyText = 'No matches',
  autoComplete = 'off',
  describedBy,
}: ComboboxProps) {
  const listId = useId();
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // Follow outside changes (a parent resetting the field, data loading in).
  useEffect(() => setText(value), [value]);

  const shown = useMemo(() => filterOptions(options, query, Math.max(options.length, 1)), [options, query]);

  useEffect(() => {
    if (!open) return;
    const el = list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function commit(next: string) {
    setText(next);
    setOpen(false);
    setQuery('');
    if (next !== value) onChange(next);
  }

  /** Leaving the field: keep an exact match (any case), custom text if allowed, else restore. */
  function settle() {
    const typed = text.trim();
    if (typed === '') {
      if (value !== '') onChange('');
      setOpen(false);
      setQuery('');
      return;
    }
    const exact = options.find((o) => foldText(o) === foldText(typed));
    if (exact) return commit(exact);
    if (allowCustom) return commit(typed);
    setText(value);
    setOpen(false);
    setQuery('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) { setOpen(true); setActive(0); return; }
      setActive((i) => Math.min(i + 1, Math.max(shown.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && shown[active]) {
        e.preventDefault();
        commit(shown[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setText(value);
        setQuery('');
      }
    } else if (e.key === 'Tab') {
      settle();
    }
  }

  const activeId = open && shown[active] ? `${listId}-opt-${active}` : undefined;

  return (
    <div
      ref={root}
      className="combobox"
      data-open={open}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) settle();
      }}
    >
      <input
        id={id}
        className="input combobox-input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-busy={loading || undefined}
        autoComplete={autoComplete}
        spellCheck={false}
        disabled={disabled}
        placeholder={loading ? 'Loading…' : placeholder}
        value={text}
        onFocus={() => { setOpen(true); setQuery(''); setActive(Math.max(0, options.indexOf(value))); }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        className="combobox-toggle"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          setOpen((o) => !o);
          setQuery('');
          root.current?.querySelector('input')?.focus();
        }}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && !disabled && (
        <ul ref={list} id={listId} role="listbox" className="combobox-list">
          {loading ? (
            <li className="combobox-empty" role="presentation">Loading…</li>
          ) : shown.length === 0 ? (
            <li className="combobox-empty" role="presentation">
              {allowCustom && text.trim() ? `Use “${text.trim()}”` : emptyText}
            </li>
          ) : (
            shown.map((o, i) => (
              <li
                key={o}
                id={`${listId}-opt-${i}`}
                role="option"
                data-index={i}
                aria-selected={o === value}
                data-active={i === active}
                className="combobox-option"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => commit(o)}
              >
                {o}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
