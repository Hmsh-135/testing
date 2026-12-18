import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { RollingNumber, useMagnetic, useVelocityTilt } from '../../components/motion';
import { SplitText } from '../../components/fx/SplitText';
import { Coin } from '../../components/fx/Coin';
import { useScrollProgress } from '../../lib/motion';

/** Where a search from the landing page should go, given who is signed in. */
export function jobSearchTarget(query: string, role: string | null, signedIn: boolean): string {
  const q = query.trim().slice(0, 120);
  const jobs = q ? `/student/jobs?q=${encodeURIComponent(q)}` : '/student/jobs';
  if (signedIn && role === 'student') return jobs;
  // Job search lives in the candidate workspace; log in first and come straight back.
  return `/login?next=${encodeURIComponent(jobs)}`;
}

/**
 * Landing hero: a big split headline and job search on the left, and on the right a
 * 3D desk of three "objects" a student collects on Hiriza (a sample score card, an
 * interview pass and an application ticket). The stack follows the pointer and fans
 * out as the page scrolls; nothing waits on scrolling to become visible.
 */
export function Hero() {
  const navigate = useNavigate();
  const { session, role } = useAuth();
  const [query, setQuery] = useState('');
  const searchButton = useMagnetic<HTMLButtonElement>(0.2, 6);
  const stage = useVelocityTilt<HTMLDivElement>(6);
  const section = useRef<HTMLElement>(null);
  useScrollProgress(section, { mode: 'exit' });

  function onSearch(e: FormEvent) {
    e.preventDefault();
    navigate(jobSearchTarget(query, role, Boolean(session)));
  }

  return (
    <section ref={section} className="hero3d" aria-labelledby="hero-title">
      <div className="hero3d-floor" aria-hidden="true" />
      <div className="hero3d-inner">
        <div className="hero3d-copy">
          <p className="hero3d-tag">AI mock interviews and verified jobs for students</p>
          <h1 id="hero-title" className="hero3d-title">
            <SplitText text="Learn. Grow." className="block" />
            <SplitText text="Get Hired." className="block hero3d-accent" start={300} />
          </h1>
          <p className="hero3d-lede">
            Take an AI mock interview in your career track, see where you are strong and where to grow, and apply to openings from verified employers.
          </p>
          <form className="hero-search" role="search" onSubmit={onSearch}>
            <label htmlFor="hero-q" className="sr-only">Search jobs by role, skill or city</label>
            <span className="hero-search-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
              id="hero-q"
              type="search"
              placeholder="Job role, skill or city…"
              value={query}
              maxLength={120}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <button ref={searchButton} type="submit" className="btn-primary">Search jobs</button>
          </form>
          <p className="hero-note">Hiriza does not guarantee placement. Assessments help you prepare and show what you can do; they do not promise a job.</p>
        </div>

        <div className="hero3d-stage" aria-label="Illustration: a sample mock interview result, interview pass and application">
          <div ref={stage} className="hero3d-desk">
            <article className="slab slab-ticket" aria-hidden="true">
              <p className="slab-kicker">Application</p>
              <p className="slab-title">Frontend Developer Intern</p>
              <p className="slab-meta">Verified employer, Bengaluru</p>
              <div className="slab-steps">
                <span data-on="true">Applied</span>
                <span data-on="true">Shortlisted</span>
                <span>Interview</span>
              </div>
            </article>

            <article className="slab slab-pass" aria-hidden="true">
              <p className="slab-kicker">Human interview</p>
              <p className="slab-title">Data Science track</p>
              <p className="slab-meta">Thursday, 4:30 pm, 45 minutes</p>
              <div className="slab-barcode" />
            </article>

            <article className="slab slab-score">
              <span className="sample-tag">Sample result, for illustration</span>
              <p className="mt-3 text-xs font-semibold text-muted">Mock interview score</p>
              <p className="slab-score-value"><RollingNumber value={82} />%</p>
              <span className="progress mt-3" data-tone="pass" aria-hidden="true"><span style={{ width: '82%' }} /></span>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip chip-pass">Passed</span>
                <span className="chip chip-gap">2 skill gaps found</span>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs" aria-label="Sample skill breakdown">
                {[
                  { label: 'Communication', value: 90 },
                  { label: 'Problem-solving', value: 78 },
                  { label: 'Technical depth', value: 52 },
                ].map((s) => (
                  <li key={s.label}>
                    <div className="flex justify-between"><span className="text-body">{s.label}</span><strong className="text-ink">{s.value}%</strong></div>
                    <span className="progress mt-1.5" data-tone={s.value >= 70 ? 'pass' : 'gap'} aria-hidden="true"><span style={{ width: `${s.value}%` }} /></span>
                  </li>
                ))}
              </ul>
            </article>

            <Coin size={88} className="hero3d-coin" />
          </div>
          <div className="hero3d-shadow" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
