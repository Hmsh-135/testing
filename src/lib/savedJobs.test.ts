import { describe, expect, it } from 'vitest';
import { SAVED_JOBS_LIMIT, normalizeSaved, readSaved, storageKey, toggleSaved } from './savedJobs';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

describe('toggleSaved', () => {
  it('adds a job at the top, then removes it on the second toggle', () => {
    const t1 = new Date('2026-12-01T10:00:00Z');
    const one = toggleSaved([], { id: A, title: 'Data Analyst', org: 'Acme' }, t1);
    expect(one).toEqual([{ id: A, title: 'Data Analyst', org: 'Acme', savedAt: t1.toISOString() }]);
    const two = toggleSaved(one, { id: B, title: 'SDE Intern', org: 'Beta' }, new Date('2026-12-02T10:00:00Z'));
    expect(two.map((j) => j.id)).toEqual([B, A]);
    expect(toggleSaved(two, { id: A, title: 'Data Analyst', org: 'Acme' }).map((j) => j.id)).toEqual([B]);
  });
  it('keeps at most the limit, dropping the oldest', () => {
    let list = normalizeSaved([]);
    for (let i = 0; i < SAVED_JOBS_LIMIT + 5; i++) {
      const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      list = toggleSaved(list, { id, title: `Job ${i}`, org: '' }, new Date(Date.UTC(2026, 0, 1, 0, i)));
    }
    expect(list).toHaveLength(SAVED_JOBS_LIMIT);
    expect(list[0].title).toBe(`Job ${SAVED_JOBS_LIMIT + 4}`);
  });
});

describe('normalizeSaved', () => {
  it('drops malformed, duplicate and unsafe entries', () => {
    const out = normalizeSaved([
      { id: A, title: 'Ok', org: 'X', savedAt: '2026-12-01T00:00:00Z' },
      { id: A, title: 'Dup', org: 'X', savedAt: '2026-12-02T00:00:00Z' },
      { id: '../etc', title: 'Bad id', org: '', savedAt: '2026-12-01T00:00:00Z' },
      { id: B, title: 42, org: '', savedAt: '2026-12-01T00:00:00Z' },
      { id: B, title: 'No date', org: '', savedAt: 'yesterday' },
      null,
    ]);
    expect(out.map((j) => j.title)).toEqual(['Ok']);
  });
  it('returns an empty list for anything that is not an array', () => {
    expect(normalizeSaved({})).toEqual([]);
    expect(normalizeSaved('x')).toEqual([]);
  });
});

describe('readSaved', () => {
  it('reads per user and survives bad storage contents', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    data.set(storageKey('u1'), JSON.stringify([{ id: A, title: 'Mine', org: '', savedAt: '2026-12-01T00:00:00Z' }]));
    data.set(storageKey('u2'), '{broken');
    expect(readSaved('u1', store).map((j) => j.title)).toEqual(['Mine']);
    expect(readSaved('u2', store)).toEqual([]);
    expect(readSaved(null, store)).toEqual([]);
  });
});
