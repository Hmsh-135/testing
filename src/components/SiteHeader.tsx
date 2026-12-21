import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { jobSearchTarget } from '../pages/landing/Hero';
import { Logo } from './Logo';
import { ScrollProgress } from './ScrollProgress';
import { SmoothScroll } from './fx/SmoothScroll';

// Only sections that exist on the landing page. Courses are out of scope for this version.
const NAV = [
  { href: '/#jobs', label: 'Jobs' },
  { href: '/#how-it-works', label: 'Mock interviews' },
  { href: '/#career-tracks', label: 'Career tracks' },
  { href: '/#for-companies', label: 'For companies' },
];

/** Header bar (PDF p.3/p.7): white, 1px #E2DCF3 bottom border, sticky, soft shadow once scrolled. */
export function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="site-header sticky top-0 z-40 border-b" data-scrolled={scrolled}>
      <a href="#main" className="skip-link">Skip to content</a>
      <SmoothScroll />
      <ScrollProgress />
      <div className="mx-auto flex h-[4.25rem] max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-6">
        <Link to="/" aria-label="Hiriza home" onClick={() => setOpen(false)}><Logo /></Link>
        {!minimal && (
          <PillNav />
        )}
        <div className="flex items-center gap-2">
          {!minimal && <HeaderSearch />}
          <ThemeToggle />
          {!minimal && (
            <div className="hidden items-center gap-3 md:flex">
              <Link to="/login" className="link px-2 text-sm">Log in</Link>
              <Link to="/get-started" className="btn-primary btn-sm">Get started</Link>
            </div>
          )}
          {!minimal && (
            <button
              type="button"
              className="btn-secondary btn-sm lg:hidden"
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? 'Close' : 'Menu'}
            </button>
          )}
        </div>
      </div>
      {!minimal && (
        <div className="mobile-nav-wrap lg:hidden" data-open={open} inert={!open}>
        <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} onClick={() => setOpen(false)} className="mobile-nav-link">{item.label}</a>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
            <Link to="/login" className="btn-secondary" onClick={() => setOpen(false)}>Log in</Link>
            <Link to="/get-started" className="btn-primary" onClick={() => setOpen(false)}>Get started</Link>
          </div>
        </nav>
        </div>
      )}
    </header>
  );
}

/** Site search: an icon that expands into a field, then opens the job search. */
function HeaderSearch() {
  const navigate = useNavigate();
  const { session, role } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) return setOpen(true);
    navigate(jobSearchTarget(query, role, Boolean(session)));
    setOpen(false);
    setQuery('');
  }

  return (
    <form
      role="search"
      className="header-search"
      data-open={open}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          setQuery('');
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && query.trim() === '') setOpen(false);
      }}
    >
      <button
        type="submit"
        className="header-search-btn"
        aria-label={open ? 'Search jobs' : 'Open job search'}
        aria-expanded={open}
        aria-controls="header-search-input"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
      <label htmlFor="header-search-input" className="sr-only">Search jobs by role, skill or city</label>
      <input
        ref={input}
        id="header-search-input"
        type="search"
        placeholder="Search jobs…"
        value={query}
        maxLength={120}
        autoComplete="off"
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
}

/**
 * Main navigation as a pill track: one raised white pill glides to whichever link
 * is hovered or focused, and otherwise rests on the landing section in view.
 */
function PillNav() {
  const { pathname } = useLocation();
  const track = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [inView, setInView] = useState<string | null>(null);
  const [pill, setPill] = useState<{ x: number; w: number; on: boolean } | null>(null);
  const target = hovered ?? inView;

  // Which landing section is on screen (only on the home page).
  useEffect(() => {
    if (pathname !== '/') {
      setInView(null);
      return;
    }
    const ids = NAV.map((n) => n.href.slice(2));
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        let best: string | null = null;
        let score = 0;
        for (const [id, r] of visible) if (r > score) { best = id; score = r; }
        setInView(best ? `/#${best}` : null);
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: [0, 0.01, 0.25, 0.5, 1] },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [pathname]);

  const measure = useCallback(() => {
    const el = target ? track.current?.querySelector<HTMLElement>(`[data-href="${target}"]`) : null;
    // When nothing is lit the pill fades out where it is, instead of jumping away.
    setPill((prev) => (el ? { x: el.offsetLeft, w: el.offsetWidth, on: true } : prev ? { ...prev, on: false } : null));
  }, [target]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  return (
    <nav ref={track} className="pill-nav hidden lg:flex" aria-label="Main navigation" onMouseLeave={() => setHovered(null)}>
      <span
        className="pill-nav-indicator"
        aria-hidden="true"
        data-visible={Boolean(pill?.on)}
        style={pill ? ({ '--pill-x': `${pill.x}px`, '--pill-w': `${pill.w}px` } as CSSProperties) : undefined}
      />
      {NAV.map((item) => (
        <a
          key={item.href}
          href={item.href}
          data-href={item.href}
          className="pill-nav-link"
          aria-current={inView === item.href ? 'location' : undefined}
          data-lit={target === item.href}
          onMouseEnter={() => setHovered(item.href)}
          onFocus={() => setHovered(item.href)}
          onBlur={() => setHovered(null)}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
