import { describe, expect, it } from 'vitest';
import { parseSkills, slugify, trackErrorMessage, validateTrackDraft } from './careerTracks';

describe('slugify', () => {
  it('makes a URL-safe slug from a track name', () => {
    expect(slugify('AI/ML Engineer')).toBe('ai-ml-engineer');
    expect(slugify('  Café  & Kitchen  Ops ')).toBe('cafe-kitchen-ops');
    expect(slugify('---')).toBe('');
    expect(slugify('x'.repeat(70)).length).toBe(60);
  });
});

describe('parseSkills', () => {
  it('splits on commas and new lines, trims, and removes duplicates in any case', () => {
    expect(parseSkills(' Python, python\nSQL ,, \n  Data   analysis ')).toEqual(['Python', 'SQL', 'Data analysis']);
    expect(parseSkills('')).toEqual([]);
  });
});

describe('validateTrackDraft', () => {
  const ok = { name: 'Cloud Engineer', slug: 'cloud-engineer', description: 'Designs and runs cloud infrastructure.', skillsText: 'AWS, Terraform', isActive: true, isPublished: true };
  it('accepts a complete draft', () => {
    expect(validateTrackDraft(ok, { isNew: true })).toEqual({});
  });
  it('mirrors the database limits', () => {
    expect(validateTrackDraft({ ...ok, name: 'X' }, { isNew: true }).name).toBeTruthy();
    expect(validateTrackDraft({ ...ok, slug: 'Bad Slug' }, { isNew: true }).slug).toBeTruthy();
    expect(validateTrackDraft({ ...ok, slug: 'Bad Slug' }, { isNew: false }).slug).toBeUndefined();
    expect(validateTrackDraft({ ...ok, description: 'Short' }, { isNew: true }).description).toBeTruthy();
    expect(validateTrackDraft({ ...ok, skillsText: 's'.repeat(61) }, { isNew: true }).skills).toBeTruthy();
    const many = Array.from({ length: 25 }, (_, i) => `Skill ${i}`).join(',');
    expect(validateTrackDraft({ ...ok, skillsText: many }, { isNew: true }).skills).toContain('24');
  });
});

describe('trackErrorMessage', () => {
  it('explains the common database refusals', () => {
    expect(trackErrorMessage({ code: '23503' })).toContain('Deactivate');
    expect(trackErrorMessage({ code: '23505' })).toContain('slug already exists');
    expect(trackErrorMessage({ code: '22023', message: 'Track name must be 2 to 80 characters.' })).toBe('Track name must be 2 to 80 characters.');
    expect(trackErrorMessage(null)).toContain('wasn’t saved');
  });
});
