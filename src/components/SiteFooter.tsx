import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LogoFull } from './Logo';

export const CONTACT = {
  phoneDisplay: '+91 63530 79269',
  phoneHref: 'tel:+916353079269',
  email: 'hiriza.services@gmail.com',
} as const;

/** Footer (PDF p.3/p.7): white, top border, ink brand line, body links with violet hover, muted copyright. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-12 sm:px-6 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]">
        <div>
          <LogoFull height={92} />
          <p className="mt-4 text-sm font-semibold text-ink">Build Careers. Power Ventures.</p>
          <p className="mt-4 max-w-xs text-xs leading-6 text-muted">Hiriza is an early-stage pilot. Any sample content on this site is clearly labelled as illustrative.</p>
        </div>
        <FooterColumn title="Explore"><a href="/#jobs">Jobs</a><a href="/#how-it-works">How it works</a><a href="/#career-tracks">Career tracks</a><a href="/#faq">Questions</a><Link to="/professional-access">Professional access</Link></FooterColumn>
        <FooterColumn title="Get started"><Link to="/get-started">Create a student account</Link><Link to="/login">Student login</Link><Link to="/work/login">Company &amp; interviewer login</Link><a href="/#for-companies">For companies</a></FooterColumn>
        <FooterColumn title="Information"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/employer-terms">Employer terms</Link></FooterColumn>
        <FooterColumn title="Contact us">
          <a className="footer-contact" href={CONTACT.phoneHref}>
            <PhoneIcon />
            <span><span className="sr-only">Phone: </span>{CONTACT.phoneDisplay}</span>
          </a>
          <a className="footer-contact" href={`mailto:${CONTACT.email}`}>
            <MailIcon />
            <span className="break-all"><span className="sr-only">Email: </span>{CONTACT.email}</span>
          </a>
        </FooterColumn>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1160px] flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} Hiriza. All rights reserved.</span>
          <span>Built around preparation, evidence, and consent.</span>
        </div>
      </div>
      <p className="footer-wordmark" aria-hidden="true">Hiriza</p>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-bold text-ink">{title}</h2>
      <div className="mt-4 flex flex-col items-start gap-3 text-sm">{children}</div>
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}
