import { Link } from 'react-router-dom';
import { SiteHeader } from '../components/SiteHeader';
import { PageShell } from '../components/ui';
import { CONTACT } from '../components/SiteFooter';

/**
 * How professional (non-student) accounts work. Only students sign themselves up;
 * every company, startup and interviewer login is created by the Hiriza team.
 */
export default function ProfessionalAccess() {
  return (
    <>
      <SiteHeader minimal />
      <PageShell
        title="Employer and interviewer access"
        intro="Only students and job seekers create their own accounts. Company, startup and interviewer logins are created by the Hiriza team, who send you a login email and a temporary password."
      >
        <section>
          <h2 className="font-display text-xl font-bold">Hiring on Hiriza</h2>
          <ol className="mt-4 space-y-5 text-ink">
            <li>
              <strong className="font-semibold">Ask the Hiriza team for a company login.</strong> Write to{' '}
              <a className="ulink" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call{' '}
              <a className="ulink whitespace-nowrap" href={CONTACT.phoneHref}>{CONTACT.phoneDisplay}</a>. We create the
              login and send you the email address and a temporary password.
            </li>
            <li>
              <strong className="font-semibold">Log in and set up your organization</strong> on the company &amp;
              interviewer login page. Add your business registration number, website and a business document.
            </li>
            <li>
              <strong className="font-semibold">We verify your business.</strong> A Hiriza administrator reviews what
              you submitted. Having a login does not grant company access on its own: approval does.
            </li>
            <li>
              <strong className="font-semibold">Start hiring.</strong> Once approved you can publish vacancies, review
              applicants, search consenting candidates and run interviews, and invite your colleagues with the right
              role each.
            </li>
          </ol>
          <div className="row mt-6">
            <Link to="/work/login" className="btn-primary btn-sm">
              Company &amp; interviewer login
            </Link>
            <a href={`mailto:${CONTACT.email}`} className="btn-secondary btn-sm">
              Request a login
            </a>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold">Interviewer and startup logins</h2>
          <p className="mt-3 text-muted">
            These accounts cannot be created on the website. The Hiriza administrator creates each
            one and sends a login email and a temporary password, which you change from your
            dashboard after signing in for the first time.
          </p>
        </section>

        <p className="alert alert-warning mt-8">
          If your company already has a Hiriza organization, ask an owner or company admin to invite
          you instead of requesting a second one. Their invitation is tied to your login email address.
        </p>

        <p className="mt-8 text-sm text-muted">
          A student or job seeker?{' '}
          <Link to="/get-started" className="ulink font-medium text-brand">
            Create your account
          </Link>{' '}
          or{' '}
          <Link to="/login" className="ulink font-medium text-brand">
            log in
          </Link>
          .
        </p>
      </PageShell>
    </>
  );
}
