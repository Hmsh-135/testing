import { describe, expect, it } from 'vitest';
import { passwordRules } from './PasswordChecklist';
import { passwordSchema } from '../../lib/validation';

describe('passwordRules', () => {
  it('ticks each rule as it is met', () => {
    expect(passwordRules('').map((r) => r.met)).toEqual([false, false, false]);
    expect(passwordRules('abc').map((r) => r.met)).toEqual([false, true, false]);
    expect(passwordRules('abcdefg1').map((r) => r.met)).toEqual([true, true, true]);
  });
  it('agrees with the schema the form submits against', () => {
    for (const pw of ['', 'abc', '12345678', 'abcdefgh', 'abcdefg1', 'pass word 9', 'ÉLÈVE123']) {
      const allMet = passwordRules(pw).every((r) => r.met);
      expect(allMet).toBe(passwordSchema.safeParse(pw).success);
    }
  });
});
