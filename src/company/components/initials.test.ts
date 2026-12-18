import { describe, expect, it } from 'vitest';
import { initialsOf } from './kit';

describe('initialsOf', () => {
  it('uses the first and last word', () => {
    expect(initialsOf('Aarav Sharma')).toBe('AS');
    expect(initialsOf('  priya  ')).toBe('PR');
  });
  it('ignores words with no letters or digits', () => {
    expect(initialsOf('Aarav Sharma (Sample)')).toBe('AS');
    expect(initialsOf('Tata & Sons')).toBe('TS');
    expect(initialsOf('L. D. College of Engineering (Sample)')).toBe('LE');
  });
  it('falls back when there is nothing usable', () => {
    expect(initialsOf('')).toBe('?');
    expect(initialsOf(null, 'H')).toBe('H');
    expect(initialsOf('( )')).toBe('?');
  });
});
