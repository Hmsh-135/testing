import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EyeIcon, Swap } from './motion';

export function Field({
  label, error, hint, htmlFor, children,
}: { label: string; error?: string; hint?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}

// Alerts (PDF p.4-5): tinted background with a hairline border in the text colour.
// Warning uses apricot, never red; red is only for real errors.
const noticeStyles = {
  info: 'alert-info',
  warn: 'alert-warning',
  error: 'alert-error',
  success: 'alert-success',
} as const;

export function Notice({ tone = 'info', children }: { tone?: keyof typeof noticeStyles; children: ReactNode }) {
  return (
    <div className={`alert ${noticeStyles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function StatusTag({ kind }: { kind: 'available' | 'building' }) {
  return kind === 'available' ? (
    <span className="chip chip-pass">Available</span>
  ) : (
    <span className="chip chip-neutral">In development</span>
  );
}

export function WorkspaceHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

export function LoadingRows({ label = 'Loading…', rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="stack-sm">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="skeleton" style={{ height: i === 0 ? '2.5rem' : '4.25rem' }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyPanel({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-block">
      <span className="state-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      </span>
      <p className="state-title">{title}</p>
      {text && <p className="state-text">{text}</p>}
      {action && <div className="row mt-2 justify-center">{action}</div>}
    </div>
  );
}

export function BackendNotConfigured() {
  return (
    <div className="card card-pad">
      <h1 className="text-2xl font-bold text-ink">The backend isn’t connected yet</h1>
      <p className="mt-3 max-w-xl text-body">
        Sign-in and saved data need a Supabase project. Add <code className="rounded bg-mist px-1.5 py-0.5 text-xs">VITE_SUPABASE_URL</code> and{' '}
        <code className="rounded bg-mist px-1.5 py-0.5 text-xs">VITE_SUPABASE_ANON_KEY</code> to the root <code className="rounded bg-mist px-1.5 py-0.5 text-xs">.env</code> or <code className="rounded bg-mist px-1.5 py-0.5 text-xs">.env.local</code>, then restart the dev server. Find the Project URL and publishable key in Supabase Dashboard → Project Settings → API.
      </p>
    </div>
  );
}

export function PageShell({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1}>
      <header className="page-hero">
        <div className="page-hero-inner">
          <h1 className="page-hero-title">{title}</h1>
          {intro && <p className="page-hero-intro">{intro}</p>}
        </div>
      </header>
      <div className="page-body">
        {children}
        <p className="mt-12 text-sm"><Link className="link" to="/">Back to the home page</Link></p>
      </div>
    </main>
  );
}

/** Password input with a show/hide toggle; the two eye icons blur into each other. */
export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'new-password' | 'current-password';
  invalid?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password-wrap">
      <input
        id={id}
        type={shown ? 'text' : 'password'}
        autoComplete={autoComplete}
        className="input"
        value={value}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        aria-controls={id}
        onClick={() => setShown((v) => !v)}
      >
        <Swap show={shown ? 'b' : 'a'} a={<EyeIcon />} b={<EyeIcon off />} />
      </button>
    </div>
  );
}

/** "Last updated" line for documents, as a machine-readable date. */
export function UpdatedDate({ iso, label = 'Last updated' }: { iso: string; label?: string }) {
  const d = new Date(`${iso}T00:00:00Z`);
  const text = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <p className="updated-date">
      {label} <time dateTime={iso}>{text}</time>
    </p>
  );
}
