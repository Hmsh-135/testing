import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

/**
 * Only students sign themselves up. Company, startup and interviewer logins are
 * created by the Hiriza team and used on a separate login page; administrators
 * have their own. Codes are entered on the page that asked for them.
 *
 * The form only renders when a backend address exists. A fake address is enough
 * for server-side rendering because nothing connects until a button is pressed.
 */
async function renderApp(path: string): Promise<string> {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example-project.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');
  const { default: App } = await import('./App');
  const { AuthProvider } = await import('./auth/AuthProvider');
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllEnvs());

describe('student login', () => {
  it('is the student door, with password and email-code sign-in', async () => {
    const html = await renderApp('/login');
    expect(html).toContain('Log in to Hiriza');
    expect(html).toContain('type="password"');
    expect(html).toContain('Email code');
    expect(html).toContain('for students and job seekers');
    expect(html).not.toContain('I am logging in as');
  });

  it('sends employers and interviewers to their own login, never to a sign-up', async () => {
    const html = await renderApp('/login');
    expect(html).toContain('Company &amp; interviewer login');
    expect(html).toContain('/work/login');
    expect(html).not.toContain('Create a work account');
    expect(html).not.toContain('kind=work');
  });
});

describe('sign-up is for students only', () => {
  it('asks for name, email and password, with no account-type choice', async () => {
    const html = await renderApp('/get-started');
    expect(html).toContain('Create your account');
    expect(html).toContain('Your full name');
    expect(html).not.toContain('What kind of account?');
    expect(html).not.toContain('Post jobs, review applicants, hire.');
    expect(html).not.toContain('aria-label="Account type"');
    expect(html).not.toContain('Organization name');
  });

  it('confirms the email with a code on the same page', async () => {
    const html = await renderApp('/get-started');
    expect(html).toMatch(/6-digit code/i);
    expect(html).toMatch(/stay on this page/i);
  });

  it('never offers to create an administrator account', async () => {
    for (const path of ['/get-started', '/login', '/work/login']) {
      const html = await renderApp(path);
      expect(html).not.toMatch(/create (an )?administrator/i);
    }
  });
});

describe('company & interviewer login', () => {
  it('is a separate page with no sign-up, explaining that Hiriza creates the logins', async () => {
    const html = await renderApp('/work/login');
    expect(html).toContain('Company &amp; interviewer login');
    expect(html).toContain('type="password"');
    expect(html).not.toContain('Create an account');
    expect(html).toMatch(/created by the Hiriza team/i);
    expect(html).toContain('hiriza.services@gmail.com');
  });

  it('turns the old work sign-up link into the work login', async () => {
    const html = await renderApp('/get-started?kind=work');
    expect(html).not.toContain('Organization name');
    expect(html).not.toContain('Create your account');
  });
});

describe('administrator login', () => {
  it('is a separate page with no account-type choice and no signup', async () => {
    const html = await renderApp('/admin/login');
    expect(html).toContain('Administrator login');
    expect(html).not.toContain('What kind of account?');
    expect(html).not.toContain('Create an account');
    expect(html).not.toContain('Create a work account');
  });
});

describe('password reset', () => {
  it('works by emailed code on one page', async () => {
    const html = await renderApp('/forgot-password');
    expect(html).toContain('Reset your password');
    expect(html).toContain('Email me a reset code');
  });
});

describe('professional access page', () => {
  it('explains that the Hiriza team creates company logins and companies are then verified', async () => {
    const html = await renderApp('/professional-access');
    expect(html).toMatch(/created by the Hiriza team/i);
    expect(html).toMatch(/verify your business/i);
    expect(html).toMatch(/does not grant company access on its own/i);
    expect(html).not.toContain('Create a work account');
  });

  it('still explains that interviewer logins come from the administrator', async () => {
    const html = await renderApp('/professional-access');
    expect(html).toContain('Interviewer and startup logins');
    expect(html).toMatch(/administrator creates each\s+one/i);
  });
});
