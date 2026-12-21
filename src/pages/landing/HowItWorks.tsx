import { useCallback, useRef, useState, type CSSProperties } from 'react';
import { StatusTag } from '../../components/ui';
import { reducedMotion, useScrollProgress } from '../../lib/motion';
import { Coin } from '../../components/fx/Coin';

const STEPS: { title: string; body: string; status: 'available' | 'building' }[] = [
  { title: 'Build your profile', body: 'Add your education, skills, projects, and resume. Your profile becomes the foundation for every next step.', status: 'available' },
  { title: 'Choose a direction', body: 'Pick the career track you want to work in. Your preparation path and assessment rubric follow that choice.', status: 'available' },
  { title: 'Show what you know', body: 'Complete an online assessment, then an AI interview when you meet the required score. You will always know when AI is involved.', status: 'available' },
  { title: 'Meet a human expert', body: 'When eligible, request a track-specific interview with a professional who evaluates you against a structured rubric.', status: 'building' },
  { title: 'Choose what gets shared', body: 'Your profile is visible to employers only after the human interview and only when you explicitly agree. You can withdraw consent.', status: 'available' },
  { title: 'Move toward opportunities', body: 'Verified employers can publish openings, review applicants, and discover candidates who have chosen to be visible.', status: 'available' },
];

const ICON = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const STEP_ICONS = [
  <svg key="profile" {...ICON}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
  <svg key="direction" {...ICON}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>,
  <svg key="show" {...ICON}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  <svg key="expert" {...ICON}><circle cx="9" cy="8" r="3.5" /><circle cx="17" cy="9" r="2.5" /><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5M15 14.5c2.6 0 4.8 1.6 5.8 4.5" /></svg>,
  <svg key="shared" {...ICON}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  <svg key="jobs" {...ICON}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></svg>,
];

const stateLabel = (i: number, active: number) => (i < active ? 'Done' : i === active ? 'You are here' : 'Next');

/** Pinned scroll on wide screens with motion allowed; otherwise the stacked layout. */
const PIN_QUERY = '(min-width: 961px) and (prefers-reduced-motion: no-preference)';
const pinned = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(PIN_QUERY).matches);

/**
 * "How it works" as a 3D board of six stage tiles.
 *
 * Wide screens: the section pins while it scrolls past. The coin hops from tile to tile
 * and the matching stage opens in the list on the left; clicking a tile or a stage title
 * scrolls to it.
 * Phones, tablets and reduced motion: the board sits under the heading (two columns, one
 * on very small screens) and a single detail card below it shows the chosen stage. Tap a
 * tile to choose it. One connected unit, never six loose cards.
 */
export function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const onChange = useCallback((p: number) => {
    if (pinned()) setActive(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999)));
  }, []);
  // The stylesheet never reads the progress variable, so it is not written (no restyle per frame).
  useScrollProgress(section, { mode: 'pin', onChange, writeVar: false });

  const goTo = useCallback((i: number) => {
    if (pinned() && section.current) {
      const el = section.current;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const range = Math.max(0, el.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top + (range * (i + 0.5)) / STEPS.length, behavior: reducedMotion() ? 'auto' : 'smooth' });
    } else {
      setActive(i);
    }
  }, []);

  const current = STEPS[active];

  return (
    <>
    <section id="how-it-works" ref={section} className="journey" style={{ '--steps': STEPS.length } as CSSProperties}>
      <div className="journey-pin">
        <div className="journey-inner">
          <div className="journey-copy">
            <h2 className="section-title mt-0">Practise, see where you stand, and move forward.</h2>
            <p className="section-lede">A structured journey that helps candidates prepare with intent, and helps the people evaluating them understand the evidence.</p>
            <ol className="journey-list" aria-label="Candidate journey">
              {STEPS.map((step, i) => (
                <li key={step.title} className="journey-step" data-active={i === active} data-done={i < active}>
                  <div className="journey-step-head">
                    <h3>
                      <button type="button" className="journey-step-btn" onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}>
                        {step.title}
                      </button>
                    </h3>
                    <StatusTag kind={step.status} />
                  </div>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="journey-scene">
            <div className="jt-board" role="group" aria-label="Journey stages">
              {STEPS.map((step, i) => (
                <button
                  type="button"
                  key={step.title}
                  className="jt-tile"
                  data-active={i === active}
                  data-done={i < active}
                  aria-pressed={i === active}
                  aria-label={`Stage ${i + 1}: ${step.title}, ${stateLabel(i, active)}`}
                  onClick={() => goTo(i)}
                  style={{ '--i': i } as CSSProperties}
                >
                  <span className="jt-icon" aria-hidden="true">{STEP_ICONS[i]}</span>
                  <span className="jt-title" aria-hidden="true">{step.title}</span>
                  <span className="jt-state" aria-hidden="true">{stateLabel(i, active)}</span>
                  {i === active && (
                    <span className="jt-token" aria-hidden="true">
                      <Coin size={46} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            {/* Phones and tablets: the chosen stage, in one card under the board. */}
            <div className="jt-detail" aria-live="polite">
              <div className="jt-detail-head">
                <span className="jt-detail-step">Stage {active + 1} of {STEPS.length}</span>
                <StatusTag kind={current.status} />
              </div>
              <h3 key={`t-${active}`} className="jt-detail-title">{current.title}</h3>
              <p key={`b-${active}`} className="jt-detail-body">{current.body}</p>
              <div className="jt-detail-nav">
                <button type="button" className="btn-secondary btn-sm" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0}>
                  Previous
                </button>
                <span className="jt-dots" aria-hidden="true">
                  {STEPS.map((_, i) => <span key={i} data-on={i === active} data-done={i < active} />)}
                </span>
                <button type="button" className="btn-primary btn-sm" onClick={() => goTo(Math.min(STEPS.length - 1, active + 1))} disabled={active === STEPS.length - 1}>
                  Next stage
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="journey-trust-wrap" aria-labelledby="trust-title">
        <div className="journey-trust">
          <h2 id="trust-title" className="journey-trust-title">Trust is built into the process.</h2>
          <ul>
            <li>AI and human assessments are clearly identified.</li>
            <li>Scores are signals for preparation, not guarantees.</li>
            <li>Employer visibility requires a completed human interview and explicit consent.</li>
            <li>Candidates can withdraw visibility consent.</li>
          </ul>
          <div className="funnel-branch">
            <div className="funnel-box funnel-box-pass"><strong>Passed (70%+)</strong><span>Move to referrals and next rounds</span></div>
            <div className="funnel-box funnel-box-gap"><strong>Needs growth</strong><span>Focused skill-gap feedback</span></div>
          </div>
        </div>
    </section>
    </>
  );
}
