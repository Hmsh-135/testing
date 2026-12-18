/** The three password rules, ticking off as they are met (mirrors passwordSchema). */
export function passwordRules(password: string): { label: string; met: boolean }[] {
  return [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'A letter', met: /[A-Za-z]/.test(password) },
    { label: 'A number', met: /\d/.test(password) },
  ];
}

export function PasswordChecklist({ password, id }: { password: string; id: string }) {
  const rules = passwordRules(password);
  const metCount = rules.filter((r) => r.met).length;
  return (
    <div className="pw-check" id={id}>
      <div className="pw-meter" aria-hidden="true">
        {rules.map((r, i) => <span key={r.label} data-on={i < metCount} />)}
      </div>
      <ul className="pw-rules">
        {rules.map((r) => (
          <li key={r.label} data-met={r.met}>
            <span className="pw-rule-mark" aria-hidden="true">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4 10-10" /></svg>
            </span>
            {r.label}
            <span className="sr-only">{r.met ? ', done' : ', not yet'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
