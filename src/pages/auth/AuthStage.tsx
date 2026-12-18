import { Link } from 'react-router-dom';
import { Coin } from '../../components/fx/Coin';
import { RollingNumber, useVelocityTilt } from '../../components/motion';
import { LogoMark } from '../../components/Logo';

export type StageScene = 'candidate' | 'employer' | 'admin';

const COPY: Record<StageScene, { title: [string, string]; lede: string; points: [string, string][] }> = {
  candidate: {
    title: ['Prove what you can do.', 'Get seen for it.'],
    lede: 'Practise with AI mock interviews in your track, see your strengths and gaps, and apply to employers Hiriza has verified.',
    points: [
      ['Verified employers', 'Every company is checked before it can post a job.'],
      ['You control visibility', 'Employers only find you if you choose to be discoverable.'],
      ['Know where you stand', 'Follow every application through to the decision.'],
    ],
  },
  employer: {
    title: ['Hire from evidence,', 'not just resumes.'],
    lede: 'Publish roles, review assessed applicants and run interviews with your whole team, once your business is verified.',
    points: [
      ['Assessed candidates', 'See assessment results, not just claims on a resume.'],
      ['Your whole team', 'Recruiters, hiring managers and interviewers, each with the right access.'],
      ['Consent respected', 'Candidate details are shared only as candidates allow.'],
    ],
  },
  admin: {
    title: ['Hiriza', 'administration.'],
    lede: 'Verification, moderation and platform settings. Every action you take here is recorded in the audit log.',
    points: [
      ['Audited', 'Approvals, suspensions and settings changes are logged.'],
      ['Least access', 'Administrator accounts are created by the Hiriza team only.'],
      ['Protected', 'Sessions end on sign-out and inactive accounts are refused.'],
    ],
  },
};

/**
 * The dark half of the sign-in screens: a headline for who is signing in and a
 * small 3D desk of sample objects that tilts with the pointer. The two scenes
 * (candidate, employer) swap in place with a short blur when the account type changes.
 */
export function AuthStage({ scene }: { scene: StageScene }) {
  const desk = useVelocityTilt<HTMLDivElement>(7);
  const copy = COPY[scene];
  return (
    <section className="auth2-stage" aria-label="About Hiriza">
      <div className="auth2-stage-floor" aria-hidden="true" />
      <Link to="/" className="auth2-brand" aria-label="Hiriza home">
        <LogoMark size={34} />
        <span>Hiriza</span>
      </Link>

      <div className="auth2-stage-copy" key={scene}>
        <p className="auth2-stage-title">
          <span>{copy.title[0]}</span>
          <span className="auth2-stage-accent">{copy.title[1]}</span>
        </p>
        <p className="auth2-stage-lede">{copy.lede}</p>
      </div>

      {scene !== 'admin' && (
        <div className="auth2-scene" aria-hidden="true">
          <div ref={desk} className="auth2-desk" data-scene={scene}>
            <div className="auth2-layer" data-shown={scene === 'candidate'}>
              <article className="aslab aslab-back">
                <p className="slab-kicker">Application</p>
                <p className="slab-title">Data Analyst Intern</p>
                <div className="slab-steps"><span data-on="true">Applied</span><span data-on="true">Shortlisted</span><span>Interview</span></div>
              </article>
              <article className="aslab aslab-front">
                <span className="sample-tag">Sample result, for illustration</span>
                <p className="mt-2 text-xs font-semibold text-muted">Mock interview score</p>
                <p className="slab-score-value"><RollingNumber value={scene === 'candidate' ? 82 : 0} />%</p>
                <span className="progress mt-3" data-tone="pass"><span style={{ width: '82%' }} /></span>
                <div className="mt-3 flex flex-wrap gap-2"><span className="chip chip-pass">Passed</span><span className="chip chip-gap">2 skill gaps found</span></div>
              </article>
            </div>
            <div className="auth2-layer" data-shown={scene === 'employer'}>
              <article className="aslab aslab-back">
                <p className="slab-kicker">Vacancy</p>
                <p className="slab-title">Frontend Developer Intern</p>
                <div className="slab-steps"><span data-on="true">Verified</span><span data-on="true">Live</span><span>12 applicants</span></div>
              </article>
              <article className="aslab aslab-front">
                <span className="sample-tag">Sample applicant, for illustration</span>
                <div className="mt-3 flex items-center gap-3">
                  <span className="auth2-avatar">AS</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">Aarav S.</p>
                    <p className="text-xs text-muted">Software Development Engineer track</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="auth2-stat"><span>Assessment</span><strong><RollingNumber value={scene === 'employer' ? 78 : 0} />%</strong></div>
                  <div className="auth2-stat"><span>Human interview</span><strong>Passed</strong></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><span className="chip chip-pass">Shortlisted</span><span className="chip chip-violet">Consent given</span></div>
              </article>
            </div>
            <Coin size={70} className="auth2-coin" />
          </div>
          <div className="auth2-scene-shadow" />
        </div>
      )}

      {scene === 'admin' && (
        <div className="auth2-scene auth2-scene-admin" aria-hidden="true">
          <Coin size={150} className="auth2-coin-solo" />
        </div>
      )}

      <ul className="auth2-points" key={`p-${scene}`}>
        {copy.points.map(([title, text]) => (
          <li key={title}>
            <span className="auth2-point-mark" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4 10-10" /></svg>
            </span>
            <span><strong>{title}.</strong> {text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
