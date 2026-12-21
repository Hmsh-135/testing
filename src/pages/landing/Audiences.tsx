import { Link } from 'react-router-dom';
import { StatusTag } from '../../components/ui';
import { Reveal } from '../../components/Reveal';

const COLUMNS = [
  {
    id: 'for-companies', title: 'For companies', lead: 'Meet early-career candidates who have already been assessed.',
    points: ['Post jobs and internships for the tracks you hire in.', 'Discover candidates who completed a human expert interview and agreed to be visible.', 'Filter by track, skills, and graduation year.', 'Read structured evaluations instead of relying on a resume alone.'],
  },
  {
    id: 'for-startups', title: 'For startups', lead: 'Find early-career talent without running every first-round interview yourself.',
    points: ['Use a dedicated startup account and dashboard.', 'Publish roles and internships for a fast-moving team.', 'Discover candidates verified by a human interviewer.', 'Track shortlists and conversations in one place.'],
  },
  {
    id: 'for-interviewers', title: 'For interviewers', lead: 'Evaluate candidates with a clear rubric and a flexible schedule.',
    points: ['Receive an account from the Hiriza team.', 'Set availability and supported career tracks.', 'Run interviews on your preferred meeting platform.', 'Submit a structured evaluation for every interview.'],
  },
];

export function Audiences() {
  return (
    <section className="section-alt"><div className="section-wrap">
      <Reveal>
        <div className="section-heading">
          <h2 className="section-title mt-0">Better signals for the people who hire and evaluate.</h2>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted">
            <StatusTag kind="available" />
            <span>Company, startup and interviewer logins are created by the Hiriza team. Companies then register and verify their organization.</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Link to="/work/login" className="btn-primary btn-sm">Company &amp; interviewer login</Link>
            <Link to="/professional-access" className="link inline-flex items-center text-sm">Learn about professional access</Link>
          </div>
        </div>
      </Reveal>
      <div className="mt-12 grid gap-8 lg:grid-cols-3">
        {COLUMNS.map((column) => (
          <Reveal key={column.id}>
            <article id={column.id} className="audience-card h-full pt-6">
              <h3 className="audience-title">{column.title}</h3>
              <p className="mt-2 text-sm font-semibold leading-6 text-ink">{column.lead}</p>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-muted">
                {column.points.map((point) => <li className="flex gap-3" key={point}><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" /><span>{point}</span></li>)}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      </div>
    </section>
  );
}
