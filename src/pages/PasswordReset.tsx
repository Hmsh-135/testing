import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ROLE_HOME, useAuth } from '../auth/AuthProvider';
import { isBackendConfigured, supabase } from '../lib/supabase';
import { emailOtpSchema, emailSchema, passwordSchema } from '../lib/validation';
import { OtpCodeInput } from './auth/OtpCodeInput';
import { cooldownRemaining, recoveryLinkProblem } from '../lib/passwordReset';
import { BackendNotConfigured, Field, Notice, PasswordInput } from '../components/ui';
import { SiteHeader } from '../components/SiteHeader';

function Shell({ title, lede, children, loginPath = '/login' }: { title: string; lede: string; children: React.ReactNode; loginPath?: string }) {
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader minimal />
      <main id="main" className="mx-auto w-full max-w-md px-5 py-10 lg:py-14">
        <h1 className="display-title">{title}</h1>
        <p className="mt-2 text-muted">{lede}</p>
        <div className="card card-pad mt-5">{children}</div>
        <p className="mt-6 text-sm text-muted">
          Remembered it?{' '}
          <Link className="ulink font-medium text-brand" to={loginPath}>
            Log in
          </Link>
        </p>
      </main>
    </div>
  );
}

type ResetStep = 'email' | 'code' | 'password' | 'done';

/**
 * /forgot-password: reset by emailed code, all on this page.
 *   1. Email: Supabase sends a one-time code (the "Reset password" email template).
 *      The answer is the same whether or not the address has an account.
 *   2. Code: verified here, which signs the person in for recovery in THIS tab.
 *   3. New password, then straight on to their dashboard.
 */
export function ForgotPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const audience = params.get('for');
  const loginPath = audience === 'work' ? '/work/login' : audience === 'admin' ? '/admin/login' : '/login';
  const { role } = useAuth();
  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const wait = cooldownRemaining(lastSentAt, now);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [wait]);

  if (!isBackendConfigured || !supabase) return <BackendNotConfigured />;

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    if (!supabase || wait > 0) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    setNotice(null);
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(parsed.data);
    setBusy(false);
    // Rate limits are the one failure worth telling apart; everything else gets the neutral answer.
    if (err && /rate|too many|429/i.test(err.message)) {
      return setError('Too many reset requests. Wait a few minutes and try again.');
    }
    setEmail(parsed.data);
    setCode('');
    setStep('code');
    setLastSentAt(Date.now());
    setNow(Date.now());
    if (step === 'code') setNotice('A new code is on its way. Use the newest email.');
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const checked = emailOtpSchema.safeParse(code);
    if (!checked.success) return setError(checked.error.issues[0].message);
    setError(null);
    setNotice(null);
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email, token: checked.data, type: 'recovery' });
    setBusy(false);
    if (err) {
      return setError(/expired/i.test(err.message) ? 'This code has expired. Request a new one.' : "That code didn't work. Check the newest email and try again.");
    }
    setStep('password');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const parsed = passwordSchema.safeParse(pw);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (pw !== confirm) return setError('The two passwords don’t match.');
    setError(null);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) {
      return setError(
        /same|different/i.test(err.message)
          ? 'Choose a password you have not used for this account before.'
          : 'The password was not changed. Request a new code and try again.',
      );
    }
    setPw('');
    setConfirm('');
    setStep('done');
  }

  if (step === 'done') {
    return (
      <Shell title="Password updated" lede="You are signed in with your new password." loginPath={loginPath}>
        <Notice tone="success">Your password was changed. Work accounts also receive a security email about it.</Notice>
        <button type="button" className="btn-primary btn mt-4 w-full" onClick={() => navigate(role ? ROLE_HOME[role] : '/', { replace: true })}>
          Continue to your dashboard
        </button>
      </Shell>
    );
  }

  if (step === 'password') {
    return (
      <Shell title="Choose a new password" lede={`For ${email}.`} loginPath={loginPath}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <Field label="New password" htmlFor="new-password" hint="At least 8 characters, with a letter and a number." error={error ?? undefined}>
            <PasswordInput id="new-password" autoComplete="new-password" value={pw} onChange={setPw} invalid={Boolean(error)} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm-password">
            <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
          </Field>
          <button type="submit" className="btn-primary btn w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      </Shell>
    );
  }

  if (step === 'code') {
    return (
      <Shell title="Check your email" lede={`If an account exists for ${email}, we sent it a reset code.`} loginPath={loginPath}>
        {notice && <Notice tone="success">{notice}</Notice>}
        <form onSubmit={verify} className="mt-2 space-y-4" noValidate>
          <Field label="Reset code" htmlFor="reset-code" error={error ?? undefined} hint="The code works once and expires after a short time. Check spam if it does not arrive.">
            <OtpCodeInput id="reset-code" value={code} onChange={setCode} invalid={Boolean(error)} autoFocus />
          </Field>
          <button type="submit" className="btn-primary btn w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
            {busy ? 'Checking…' : 'Continue'}
          </button>
          <div className="otp-actions">
            <button type="button" className="btn-quiet" disabled={busy || wait > 0} onClick={() => void sendCode()}>
              {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
            </button>
            <button type="button" className="btn-quiet" onClick={() => { setStep('email'); setError(null); setNotice(null); }}>
              Use a different email
            </button>
          </div>
        </form>
      </Shell>
    );
  }

  return (
    <Shell title="Reset your password" lede="Enter the email you sign in with. We will email you a code to choose a new password." loginPath={loginPath}>
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <Field label="Email" htmlFor="reset-email" error={error ?? undefined}>
          <input id="reset-email" type="email" inputMode="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <button type="submit" className="btn-primary btn w-full" disabled={busy || wait > 0} data-progress={busy} aria-busy={busy}>
          {busy ? 'Sending…' : wait > 0 ? `Send again in ${wait}s` : 'Email me a reset code'}
        </button>
      </form>
    </Shell>
  );
}

/**
 * /reset-password: kept for reset links sent before codes replaced them. Supabase reads
 * the link, signs the person in for recovery, and this page lets them set a new password.
 */
export function ResetPassword() {
  const { session, role, loading } = useAuth();
  const navigate = useNavigate();
  const [linkProblem] = useState(() =>
    typeof window === 'undefined' ? null : recoveryLinkProblem(window.location.hash, window.location.search),
  );
  const [waited, setWaited] = useState(false);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  // Give the client a moment to read the link before saying it did not work.
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(t);
  }, []);

  if (!isBackendConfigured || !supabase) return <BackendNotConfigured />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const parsed = passwordSchema.safeParse(pw);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (pw !== confirm) return setError('The two passwords don’t match.');
    setError(null);
    setFailed(null);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) {
      setFailed(
        /same|different/i.test(err.message)
          ? 'Choose a password you have not used for this account before.'
          : 'The password was not changed. Ask for a new reset link and try again.',
      );
      return;
    }
    setDone(true);
    setPw('');
    setConfirm('');
  }

  if (linkProblem) {
    return (
      <Shell title="Reset link not valid" lede="Reset links work once and expire after a short time.">
        <Notice tone="error">{linkProblem}</Notice>
        <Link className="btn-primary btn mt-4 w-full" to="/forgot-password">
          Ask for a new link
        </Link>
      </Shell>
    );
  }

  if (!session) {
    return (
      <Shell title="Choose a new password" lede="Open this page from the link in your reset email.">
        {loading || !waited ? (
          <p className="text-sm text-muted">Checking your reset link…</p>
        ) : (
          <>
            <Notice tone="error">We could not read a reset link here. It may have expired or already been used.</Notice>
            <Link className="btn-primary btn mt-4 w-full" to="/forgot-password">
              Ask for a new link
            </Link>
          </>
        )}
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title="Password updated" lede="Use your new password the next time you sign in.">
        <Notice tone="success">Your password was changed. Work accounts also receive a security email about it.</Notice>
        <button
          type="button"
          className="btn-primary btn mt-4 w-full"
          onClick={() => navigate(role ? ROLE_HOME[role] : '/')}
        >
          Continue
        </button>
      </Shell>
    );
  }

  return (
    <Shell title="Choose a new password" lede={`For ${session.user.email ?? 'your account'}.`}>
      {failed && <Notice tone="error">{failed}</Notice>}
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Field label="New password" htmlFor="new-password" hint="At least 8 characters, with a letter and a number." error={error ?? undefined}>
          <PasswordInput id="new-password" autoComplete="new-password" value={pw} onChange={setPw} invalid={Boolean(error)} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirm-password">
          <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        </Field>
        <button type="submit" className="btn-primary btn w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </Shell>
  );
}
