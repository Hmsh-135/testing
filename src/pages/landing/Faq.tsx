import { TRACKS } from '../../config/tracks';

/**
 * Frequently asked questions. Every answer restates a rule the product already
 * enforces elsewhere on this page or in the workspaces; nothing here is a new claim.
 */
const FAQ: { q: string; a: string }[] = [
  {
    q: 'Does Hiriza guarantee me a job?',
    a: 'No. Assessments help you prepare and show what you can do. Scores are signals for preparation, and they do not promise an interview, an offer or a placement.',
  },
  {
    q: 'When can employers see my profile?',
    a: 'Only after you complete a human expert interview and explicitly agree to be visible. You can withdraw that consent at any time from your workspace, and your resume is never shown by default.',
  },
  {
    q: 'Will I know when AI is involved?',
    a: 'Yes. AI and human assessments are always labelled. You take the AI interview after the online assessment, and a human interview is a separate step that you request when you are eligible.',
  },
  {
    q: 'What happens after a mock interview?',
    a: 'A score of 70% or more moves you toward referrals and next rounds. Below that, you get focused feedback on the skills to work on, and you can practise again.',
  },
  {
    q: 'How are employers checked?',
    a: 'Every company is verified by the Hiriza team before it can publish a vacancy, and each new vacancy is reviewed. Employer names stay confidential in search until you apply.',
  },
  {
    q: 'Which career tracks are available?',
    a: `${TRACKS.map((t) => t.name).join(', ')}. Each track has its own interview questions and evaluation rubric.`,
  },
  {
    q: 'How do interviewers and startups get access?',
    a: 'Interviewer and startup logins are created by the Hiriza team. Employers can register a work account themselves and then verify their organization.',
  },
];

export function Faq() {
  return (
    <section id="faq" className="section-wrap" aria-labelledby="faq-title">
      <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
        <div className="section-heading">
          <h2 id="faq-title" className="section-title mt-0">Questions, answered</h2>
          <p className="section-lede">How assessments, visibility and employer checks work on Hiriza.</p>
        </div>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>
                {item.q}
                <span className="faq-mark" aria-hidden="true" />
              </summary>
              <p className="faq-answer">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
