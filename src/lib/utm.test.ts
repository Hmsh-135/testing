import { describe, expect, it } from 'vitest';
import { UTM_STORAGE_KEY, captureUtm, cleanUtmValue, parseUtm, readUtm, utmSignupMetadata } from './utm';

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

const T0 = new Date('2026-12-01T10:00:00Z');

describe('cleanUtmValue', () => {
  it('keeps ordinary campaign values and trims them', () => {
    expect(cleanUtmValue('  linkedin ')).toBe('linkedin');
    expect(cleanUtmValue('winter-2026_batch.1')).toBe('winter-2026_batch.1');
  });
  it('drops markup characters and caps the length', () => {
    expect(cleanUtmValue('<script>alert(1)</script>')).toBe('scriptalert1/script');
    expect(cleanUtmValue('x'.repeat(300))?.length).toBe(100);
  });
  it('treats missing or empty values as absent', () => {
    expect(cleanUtmValue(null)).toBeUndefined();
    expect(cleanUtmValue('   ')).toBeUndefined();
    expect(cleanUtmValue('<>')).toBeUndefined();
  });
});

describe('parseUtm', () => {
  it('reads only the utm_ parameters', () => {
    expect(parseUtm('?utm_source=google&utm_medium=cpc&q=sql', '/', T0)).toEqual({
      source: 'google', medium: 'cpc', landing_path: '/', captured_at: '2026-12-01T10:00:00.000Z',
    });
  });
  it('returns null without any utm_ parameter', () => {
    expect(parseUtm('?q=sql&ref=x', '/', T0)).toBeNull();
    expect(parseUtm('', '/', T0)).toBeNull();
  });
});

describe('captureUtm and readUtm', () => {
  it('stores the first campaign and keeps it over a later one', () => {
    const store = memoryStore();
    captureUtm('?utm_source=newsletter', '/', store, T0);
    const later = new Date(T0.getTime() + 60_000);
    expect(captureUtm('?utm_source=google', '/jobs', store, later)?.source).toBe('newsletter');
    expect(readUtm(store, later)?.source).toBe('newsletter');
  });
  it('stores nothing when the address has no utm_ parameters', () => {
    const store = memoryStore();
    expect(captureUtm('?q=data', '/', store, T0)).toBeNull();
    expect(store.data.size).toBe(0);
  });
  it('expires after 30 days and removes the record', () => {
    const store = memoryStore();
    captureUtm('?utm_campaign=launch', '/', store, T0);
    const day31 = new Date(T0.getTime() + 31 * 24 * 3600 * 1000);
    expect(readUtm(store, day31)).toBeNull();
    expect(store.data.has(UTM_STORAGE_KEY)).toBe(false);
  });
  it('ignores malformed stored data', () => {
    const store = memoryStore();
    store.setItem(UTM_STORAGE_KEY, '{not json');
    expect(readUtm(store, T0)).toBeNull();
  });
});

describe('utmSignupMetadata', () => {
  it('adds signup_utm only when a campaign was captured', () => {
    const store = memoryStore();
    expect(utmSignupMetadata(store, T0)).toEqual({});
    captureUtm('?utm_source=campus&utm_content=poster', '/get-started', store, T0);
    expect(utmSignupMetadata(store, T0)).toEqual({
      signup_utm: { source: 'campus', content: 'poster', landing_path: '/get-started', captured_at: '2026-12-01T10:00:00.000Z' },
    });
  });
  it('works without storage', () => {
    expect(utmSignupMetadata(null, T0)).toEqual({});
  });
});
