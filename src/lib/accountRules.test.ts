import { describe, expect, it } from 'vitest';
import { normalisePhone, validateNewAccount } from '../../supabase/functions/_shared/accountRules.ts';

const company = {
  email: 'Hiring@Acme.com ', fullName: ' Priya Sharma ', role: 'company', password: 'Sturdy-pass-123',
  organizationName: ' Acme Corp ', designation: 'Talent Lead', phone: '+91 63530 79269',
};
const interviewer = { email: 'expert@mail.com', fullName: 'Dr. Rao', role: 'interviewer', password: 'Sturdy-pass-123' };

describe('validateNewAccount', () => {
  it('normalises and accepts a company login with its organization and phone', () => {
    const r = validateNewAccount(company);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.email).toBe('hiring@acme.com');
      expect(r.value.fullName).toBe('Priya Sharma');
      expect(r.value.organizationName).toBe('Acme Corp');
      expect(r.value.phone).toBe('+916353079269');
    }
  });
  it('accepts an interviewer without company details', () => {
    const r = validateNewAccount(interviewer);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.organizationName).toBeNull();
  });
  it('requires organization, job title and an international mobile number for a company', () => {
    const r = validateNewAccount({ ...company, organizationName: ' ', designation: '', phone: '6353079269' });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.organizationName).toBeDefined();
      expect(r.errors.designation).toBeDefined();
      expect(r.errors.phone).toBeDefined();
    }
  });
  it('allows only company, interviewer, and startup; never student or admin', () => {
    for (const role of ['interviewer', 'startup']) expect(validateNewAccount({ ...interviewer, role }).ok).toBe(true);
    for (const role of ['admin', 'student', '', 'superuser']) {
      const r = validateNewAccount({ ...interviewer, role });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.role).toBeDefined();
    }
  });
  it('rejects bad emails and names', () => {
    expect(validateNewAccount({ ...interviewer, email: 'nope' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, email: 'a b@c.com' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, fullName: '   ' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, fullName: 'x'.repeat(121) }).ok).toBe(false);
  });
  it('enforces password strength', () => {
    expect(validateNewAccount({ ...interviewer, password: 'short1' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, password: 'allletterspassword' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, password: '1234567890123' }).ok).toBe(false);
    expect(validateNewAccount({ ...interviewer, password: 'x1'.repeat(40) }).ok).toBe(false);
  });
  it('strips the separators people type in phone numbers', () => {
    expect(normalisePhone('+91 (63530) 792-69')).toBe('+916353079269');
  });
});
