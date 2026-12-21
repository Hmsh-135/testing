import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ROLE_HOME, useAuth, type AppRole } from '../auth/AuthProvider';
import { isBackendConfigured, phoneOtpEnabled, supabase } from '../lib/supabase';
import { emailOtpSchema, emailSchema, fieldErrors, otpSchema, phoneSchema, signUpSchema } from '../lib/validation';
import { safeNextPath } from '../lib/redirect';
import { BackendNotConfigured, Field, Notice, PasswordInput } from '../components/ui';
import { SmoothScroll } from '../components/fx/SmoothScroll';
import { ThemeToggle } from '../components/ThemeToggle';
import { CONTACT } from '../components/SiteFooter';
import { AuthStage } from './auth/AuthStage';
import { PasswordChecklist } from './auth/PasswordChecklist';
import { OtpCodeInput } from './auth/OtpCodeInput';
import { useGlide } from '../components/motion';
import { utmSignupMetadata } from '../lib/utm';
import { SharedTransition } from '../components/transitions';
import { IconBriefcase, IconUsers } from '../company/components/kit';

type Mode = 'login' | 'signup';
/** Who a page is for. Students are the only accounts that can sign themselves up. */
export type Audience = 'student' | 'work' | 'admin';
type Method = 'password' | 'code' | 'phone';
type Step = 'form' | 'verify';

export const STUDENT_LOGIN_PATH = '/login';
export const WORK_LOGIN_PATH = '/work/login';
export const ADMIN_LOGIN_PATH = '/admin/login';

const ALLOWED: Record<Audience, readonly AppRole[]> = {
  student: ['student'],
  work: ['company', 'startup', 'interviewer'],
  admin: ['admin'],
};

/** Seconds before another code can be requested from the same page. */
const RESEND_SECONDS = 60;

interface Props {
  mode: Mode;
  audience?: Audience;
  /** @deprecated use audience="admin" */
  fixedRole?: 'admin';
}

export default function AuthPage({ mode, audience: audienceProp, fixedRole }: Props) {
  const audience: Audience = audienceProp ?? (fixedRole === 'admin' ? 'admin' : 'student');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { session, role, status, signOut } = useAuth();

  const isSignup = mode === 'signup' && audience === 'student';
  const nextPath = safeNextPath(params.get('next'));

  const [method, setMethod] = useState<Method>('password');
  const [step, setStep] = useState<Step>('form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeTarget, setCodeTarget] = useState<{ kind: 'signup' | 'login' | 'phone'; to: string } | null>(null);
  const [lastSentAt, setLastSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [wrongDoor, setWrongDoor] = useState<Audience | null>(null);
  const [busy, setBusy] = useState(false);
  const attempted = useRef(false);

  const wait = lastSentAt === null ? 0 : Math.max(0, RESEND_SECONDS - Math.floor((now - lastSentAt) / 1000));
  useEffect(() => {
    if (wait <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [wait]);

  // After a sign-in on THIS page: send the person to their dashboard in this same tab,
  // or, if the account belongs behind another door, sign it out and say which one.
  useEffect(() => {
    if (!session || !role || !status) return;
    if (attempted.current) {
      attempted.current = false;
      if (!ALLOWED[audience].includes(role)) {
        const door: Audience = role === 'admin' ? 'admin' : role === 'student' ? 'student' : 'work';
        void signOut().then(() => {
          setStep('form');
          setWrongDoor(door);
          setMessage({ tone: 'error', text: WRONG_DOOR_TEXT[door] });
        });
        return;
      }
      if (status !== 'active' && role !== 'company') {
        void signOut().then(() =>
          setMessage({ tone: 'error', text: "This account isn't active. Contact the Hiriza team for help." }),
        );
        return;
      }
    }
    if (status === 'active' || role === 'company') {
      navigate(nextPath || ROLE_HOME[role], { replace: true });
    }
  }, [session, role, status, navigate, signOut, nextPath, audience]);

  function resetFeedback() {
    setErrors({});
    setMessage(null);
    setWrongDoor(null);
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    resetFeedback();

    if (isSignup) {
      const r = signUpSchema.safeParse({ email, password });
      const nameOk = fullName.trim().length >= 2 && fullName.trim().length <= 120;
      if (!r.success || !nameOk) {
        setErrors({ ...(r.success ? {} : fieldErrors(r.error)), ...(nameOk ? {} : { fullName: 'Enter your full name.' }) });
        return;
      }
      setBusy(true);
      attempted.current = true;
      const { data, error } = await supabase.auth.signUp({
        email: r.data.email,
        password,
        options: { data: { account_kind: 'personal', full_name: fullName.trim(), ...utmSignupMetadata() } },
      });
      setBusy(false);
      if (error) {
        attempted.current = false;
        setMessage({ tone: 'error', text: friendly(error.message) });
        return;
      }
      if (!data.session) {
        // Email confirmation is on: a 6-digit code was emailed. Stay on this page.
        attempted.current = false;
        setCodeTarget({ kind: 'signup', to: r.data.email });
        setCode('');
        setStep('verify');
        setLastSentAt(Date.now());
        setNow(Date.now());
      }
      return;
    }

    const errs: Record<string, string> = {};
    const checkedEmail = emailSchema.safeParse(email);
    if (!checkedEmail.success) errs.email = checkedEmail.error.issues[0].message;
    if (password.length === 0) errs.password = 'Enter your password.';
    if (Object.keys(errs).length || !checkedEmail.success) return setErrors(errs);

    setBusy(true);
    attempted.current = true;
    const { error } = await supabase.auth.signInWithPassword({ email: checkedEmail.data, password });
    setBusy(false);
    if (error) {
      attempted.current = false;
      if (/email not confirmed/i.test(error.message)) {
        // Signed up but never entered the code: send a fresh one and ask for it here.
        await supabase.auth.resend({ type: 'signup', email: checkedEmail.data });
        setCodeTarget({ kind: 'signup', to: checkedEmail.data });
        setCode('');
        setStep('verify');
        setLastSentAt(Date.now());
        setNow(Date.now());
        setMessage({ tone: 'info', text: 'Confirm your email first. We sent a new code to your inbox.' });
        return;
      }
      setMessage({ tone: 'error', text: /rate|too many/i.test(error.message) ? 'Too many attempts. Wait a minute and try again.' : "That email and password don't match. Check them and try again." });
    }
  }

  /** Login by emailed code (students). The answer is the same whether or not the email has an account. */
  async function sendLoginCode(e?: FormEvent) {
    e?.preventDefault();
    if (!supabase || wait > 0) return;
    resetFeedback();
    const checked = emailSchema.safeParse(codeTarget?.kind === 'login' ? codeTarget.to : email);
    if (!checked.success) return setErrors({ email: checked.error.issues[0].message });
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: checked.data, options: { shouldCreateUser: false } });
    setBusy(false);
    if (error && /rate|too many|429/i.test(error.message)) {
      return setMessage({ tone: 'error', text: 'Too many code requests. Wait a few minutes and try again.' });
    }
    if (error && /smtp|sending|mailer/i.test(error.message)) {
      return setMessage({ tone: 'error', text: 'We could not send the email right now. Try again in a few minutes.' });
    }
    setCodeTarget({ kind: 'login', to: checked.data });
    setCode('');
    setStep('verify');
    setLastSentAt(Date.now());
    setNow(Date.now());
  }

  async function sendPhoneCode(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    resetFeedback();
    const parsed = phoneSchema.safeParse(phone);
    if (!parsed.success) return setErrors({ phone: parsed.error.issues[0].message });
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: parsed.data,
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (error) return setMessage({ tone: 'error', text: friendly(error.message) });
    setCodeTarget({ kind: 'phone', to: parsed.data });
    setCode('');
    setStep('verify');
    setLastSentAt(Date.now());
    setNow(Date.now());
  }

  async function resendCode() {
    if (!supabase || !codeTarget || wait > 0) return;
    resetFeedback();
    if (codeTarget.kind === 'login') return sendLoginCode();
    setBusy(true);
    const { error } =
      codeTarget.kind === 'signup'
        ? await supabase.auth.resend({ type: 'signup', email: codeTarget.to })
        : await supabase.auth.signInWithOtp({ phone: codeTarget.to, options: { shouldCreateUser: false } });
    setBusy(false);
    if (error && /rate|too many|429/i.test(error.message)) {
      return setMessage({ tone: 'error', text: 'Too many code requests. Wait a few minutes and try again.' });
    }
    setLastSentAt(Date.now());
    setNow(Date.now());
    setMessage({ tone: 'success', text: 'A new code is on its way. Use the newest email.' });
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !codeTarget) return;
    resetFeedback();
    const checked = (codeTarget.kind === 'phone' ? otpSchema : emailOtpSchema).safeParse(code);
    if (!checked.success) return setErrors({ code: checked.error.issues[0].message });
    setBusy(true);
    attempted.current = true;
    const { error } =
      codeTarget.kind === 'phone'
        ? await supabase.auth.verifyOtp({ phone: codeTarget.to, token: checked.data, type: 'sms' })
        : await supabase.auth.verifyOtp({ email: codeTarget.to, token: checked.data, type: 'email' });
    setBusy(false);
    if (error) {
      attempted.current = false;
      setErrors({
        code: /expired/i.test(error.message)
          ? 'This code has expired. Request a new one.'
          : "That code didn't work. Check the newest email and try again.",
      });
    }
    // On success the effect above takes the person to their dashboard in this tab.
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  // Company accounts are no longer self-service: the old link lands on the work login.
  if (mode === 'signup' && params.get('kind') === 'work') {
    return <Navigate to={`${WORK_LOGIN_PATH}?from=signup`} replace />;
  }

  const fromWorkSignup = audience === 'work' && params.get('from') === 'signup';

  const heading =
    step === 'verify'
      ? 'Check your email'
      : audience === 'admin'
        ? 'Administrator login'
        : audience === 'work'
          ? 'Company & interviewer login'
          : isSignup
            ? 'Create your account'
            : 'Log in to Hiriza';

  const lede =
    step === 'verify' && codeTarget
      ? codeTarget.kind === 'phone'
        ? `Enter the code we texted to ${codeTarget.to}.`
        : `Enter the code we sent to ${codeTarget.to}. You will continue right here once it is confirmed.`
      : audience === 'admin'
        ? 'For Hiriza administrators only.'
        : audience === 'work'
          ? 'For employers and interviewers. Use the login details the Hiriza team gave you.'
          : isSignup
            ? 'For students and job seekers. Build a profile, take assessments, and apply to verified employers.'
            : 'Welcome back.';

  return (
    <div className="auth2">
      <a href="#main" className="skip-link">Skip to content</a>
      <SmoothScroll />
      <AuthStage scene={audience === 'admin' ? 'admin' : audience === 'work' ? 'employer' : 'candidate'} />

      <main id="main" tabIndex={-1} className="auth2-panel">
        <div className="auth2-topbar">
          <Link to="/" className="nav-btn nav-btn-ghost">
            <ArrowGlyph dir="left" />
            <span>Back to home</span>
          </Link>
          <div className="auth2-topbar-end">
            {audience === 'student' && (
              <p className="auth2-switch">
                {isSignup ? (
                  <>
                    <span className="auth2-switch-q">Already have an account?</span>
                    <Link to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'} className="nav-btn nav-btn-glow">
                      <span>Log in</span>
                      <ArrowGlyph />
                    </Link>
                  </>
                ) : (
                  <>
                    <span className="auth2-switch-q">New to Hiriza?</span>
                    <Link to={nextPath ? `/get-started?next=${encodeURIComponent(nextPath)}` : '/get-started'} className="nav-btn nav-btn-glow">
                      <span>Create an account</span>
                      <ArrowGlyph />
                    </Link>
                  </>
                )}
              </p>
            )}
            {audience === 'work' && (
              <p className="auth2-switch">
                <span className="auth2-switch-q">A student?</span>
                <Link to="/login" className="nav-btn nav-btn-glow">
                  <span>Student login</span>
                  <ArrowGlyph />
                </Link>
              </p>
            )}
            <ThemeToggle />
          </div>
        </div>

        <div className="auth2-body">
          <h1 className="auth2-title">{heading}</h1>
          <p className="auth2-lede">{lede}</p>

          {fromWorkSignup && step === 'form' && (
            <div className="mt-6">
              <Notice tone="info">
                Company and interviewer accounts are created by the Hiriza team, not on the website. Contact us at{' '}
                <a className="ulink" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or{' '}
                <a className="ulink" href={CONTACT.phoneHref}>{CONTACT.phoneDisplay}</a> and we will send your login.
              </Notice>
            </div>
          )}

          <SharedTransition name="primary-cta">
            <div className="auth2-form">{step === 'verify' ? renderVerify() : renderForm()}</div>
          </SharedTransition>

          {message && (
            <div className="mt-4">
              <Notice tone={message.tone}>{message.text}</Notice>
            </div>
          )}
          {wrongDoor && (
            <Link
              to={wrongDoor === 'work' ? WORK_LOGIN_PATH : wrongDoor === 'admin' ? ADMIN_LOGIN_PATH : STUDENT_LOGIN_PATH}
              className="btn-secondary mt-3 w-full"
            >
              {wrongDoor === 'work' ? 'Go to the company & interviewer login' : wrongDoor === 'admin' ? 'Go to the administrator login' : 'Go to the student login'}
            </Link>
          )}

          {audience === 'student' && step === 'form' && !isSignup && (
            <Link to={WORK_LOGIN_PATH} className="alt-cta">
              <span className="alt-cta-icon" aria-hidden="true"><IconBriefcase /></span>
              <span className="alt-cta-text">
                <span className="alt-cta-kicker">Employer or interviewer?</span>
                <span className="alt-cta-title">Company &amp; interviewer login</span>
              </span>
              <span className="alt-cta-arrow" aria-hidden="true"><ArrowGlyph /></span>
            </Link>
          )}

          {audience === 'work' && step === 'form' && (
            <div className="auth2-help">
              <span className="auth2-help-icon" aria-hidden="true"><IconUsers /></span>
              <p>
                <strong>No login yet?</strong> Accounts for companies and interviewers are created by the Hiriza team.
                Write to <a className="ulink" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call{' '}
                <a className="ulink whitespace-nowrap" href={CONTACT.phoneHref}>{CONTACT.phoneDisplay}</a>.
              </p>
            </div>
          )}

          <p className="auth2-legal">
            By continuing you agree to our <Link to="/terms">terms</Link> and <Link to="/privacy">privacy notice</Link>.
          </p>
        </div>
      </main>
    </div>
  );

  function renderVerify(): ReactNode {
    const target = codeTarget;
    if (!target) return null;
    return (
      <form onSubmit={verifyCode} className="space-y-4" noValidate>
        <div className="otp-sent" role="status">
          <span className="otp-sent-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
          </span>
          <span>
            {target.kind === 'phone' ? 'Code sent by SMS to ' : 'Code sent to '}
            <strong className="break-all">{target.to}</strong>. It expires after a short time; check spam if it does not arrive.
          </span>
        </div>
        <Field label={target.kind === 'phone' ? '6-digit code' : 'Verification code'} htmlFor="otp-code" error={errors.code}>
          <OtpCodeInput id="otp-code" value={code} onChange={setCode} invalid={Boolean(errors.code)} maxLength={target.kind === 'phone' ? 6 : 10} autoFocus />
        </Field>
        <button className="btn-primary btn-lg w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
          {busy ? 'Checking…' : target.kind === 'signup' ? 'Confirm and continue' : 'Verify and log in'}
        </button>
        <div className="otp-actions">
          <button type="button" className="btn-quiet" onClick={() => void resendCode()} disabled={busy || wait > 0}>
            {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </button>
          <button
            type="button"
            className="btn-quiet"
            onClick={() => {
              setStep('form');
              setCode('');
              resetFeedback();
            }}
          >
            {target.kind === 'phone' ? 'Use a different number' : 'Use a different email'}
          </button>
        </div>
      </form>
    );
  }

  function renderForm(): ReactNode {
    if (!isBackendConfigured) return <BackendNotConfigured />;
    const parts: ReactNode[] = [];
    const showMethods = audience === 'student' && !isSignup;

    if (showMethods) {
      parts.push(
        <MethodSwitch
          key="method-tabs"
          method={method}
          methods={phoneOtpEnabled ? ['password', 'code', 'phone'] : ['password', 'code']}
          onChange={(m) => {
            setMethod(m);
            resetFeedback();
          }}
        />,
      );
    }

    const activeMethod: Method = showMethods ? method : 'password';

    if (activeMethod === 'password') {
      parts.push(
        <form key="password-form" onSubmit={submitPassword} className="space-y-4" noValidate>
          {isSignup && (
            <Field label="Your full name" htmlFor="full-name" error={errors.fullName}>
              <input id="full-name" className="input" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </Field>
          )}
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input id="email" type="email" inputMode="email" autoComplete={audience === 'work' ? 'username' : 'email'} className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              invalid={Boolean(errors.password)}
              onChange={setPassword}
            />
          </Field>
          {isSignup && <PasswordChecklist password={password} id="password-rules" />}
          {!isSignup && (
            <p className="-mt-2 flex justify-end">
              <Link className="nav-btn nav-btn-soft nav-btn-sm" to={audience === 'work' ? '/forgot-password?for=work' : audience === 'admin' ? '/forgot-password?for=admin' : '/forgot-password'}>
                <KeyGlyph />
                <span>Forgot your password?</span>
              </Link>
            </p>
          )}
          {isSignup && (
            <p className="muted-sm">We will email you a 6-digit code to confirm your address. You stay on this page.</p>
          )}
          <button className="btn-primary btn-lg w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
          </button>
        </form>,
      );
    }

    if (activeMethod === 'code') {
      parts.push(
        <form key="code-form" onSubmit={sendLoginCode} className="space-y-4" noValidate>
          <Field label="Email" htmlFor="code-email" error={errors.email} hint="We will email you a one-time code. No password needed.">
            <input id="code-email" type="email" inputMode="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button className="btn-primary btn-lg w-full" disabled={busy || wait > 0} data-progress={busy} aria-busy={busy}>
            {busy ? 'Sending…' : wait > 0 ? `Send again in ${wait}s` : 'Email me a code'}
          </button>
        </form>,
      );
    }

    if (activeMethod === 'phone') {
      parts.push(
        <form key="phone-form" onSubmit={sendPhoneCode} className="space-y-4" noValidate>
          <Field label="Mobile number" htmlFor="phone" error={errors.phone} hint="Include the country code, for example +919876543210.">
            <input id="phone" type="tel" autoComplete="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <button className="btn-primary btn-lg w-full" disabled={busy} data-progress={busy} aria-busy={busy}>
            {busy ? 'Sending…' : 'Send code'}
          </button>
        </form>,
      );
    }

    if (audience === 'student' && !isSignup) {
      parts.push(
        <p key="role-note" className="muted-sm mt-4">
          This login is for students and job seekers. We take you to your dashboard automatically.
        </p>,
      );
    }

    return <>{parts}</>;
  }
}

const WRONG_DOOR_TEXT: Record<Audience, string> = {
  work: 'This is a company or interviewer login. Please sign in on the company & interviewer login page.',
  student: 'This is a student account. Students sign in on the student login page.',
  admin: 'Administrators sign in on the administrator login page.',
};

const METHOD_LABEL: Record<Method, string> = { password: 'Password', code: 'Email code', phone: 'Phone' };

function MethodSwitch({ method, methods, onChange }: { method: Method; methods: Method[]; onChange: (m: Method) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const glide = useGlide(ref, '[aria-selected="true"]', method);
  return (
    <div ref={ref} className="segmented mb-5" role="tablist" aria-label="Sign-in method">
      {glide && (
        <span
          className="segmented-pill"
          aria-hidden="true"
          style={{ '--seg-x': `${glide.x - 4}px`, '--seg-w': `${glide.w}px` } as CSSProperties}
        />
      )}
      {methods.map((m, i) => (
        <button
          key={m}
          type="button"
          role="tab"
          aria-selected={method === m}
          className="segmented-option"
          onClick={() => onChange(m)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + methods.length) % methods.length;
              onChange(methods[j]);
              (e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])[j]?.focus();
            }
          }}
          tabIndex={method === m ? 0 : -1}
        >
          {METHOD_LABEL[m]}
        </button>
      ))}
    </div>
  );
}

function friendly(message: string): string {
  if (/already registered|already exists/i.test(message))
    return 'An account with this email already exists. Try logging in instead.';
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Wait a minute and try again.';
  if (/error sending confirmation|sending.*email|smtp|mailer/i.test(message))
    return 'We could not send the confirmation email right now. Try again in a few minutes.';
  if (/unable to validate email|invalid format|email.*invalid/i.test(message))
    return 'This email address was rejected. Check it and try again.';
  if (/signups not allowed/i.test(message)) return 'New account sign-ups are closed right now.';
  if (/database error saving new user/i.test(message))
    return 'Your account could not be created. Please try again later.';
  if (/failed to fetch|networkerror|fetch/i.test(message))
    return 'Cannot reach Hiriza right now. Check your connection and try again.';
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/sms|phone|provider/i.test(message)) return "Phone sign-in isn't available right now. Use email instead.";
  if (import.meta.env.DEV && message) return `Something went wrong: ${message}`;
  return 'Something went wrong. Check your details and try again.';
}

function ArrowGlyph({ dir = 'right' }: { dir?: 'left' | 'right' }) {
  return (
    <svg className="nav-btn-arrow" data-dir={dir} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      {dir === 'right' ? (
        <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M13 8H4M7.5 4.5 4 8l3.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function KeyGlyph() {
  return (
    <svg className="nav-btn-key" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="5.5" cy="10.5" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.7 8.3 13.5 2.5M11 5l1.8 1.8M12.6 3.4l1.4 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
