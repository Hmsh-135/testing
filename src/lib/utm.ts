/**
 * First-touch campaign attribution (UTM parameters).
 *
 * When a visitor arrives with utm_* parameters, the values are cleaned and kept in
 * this browser for 30 days. At sign-up they are attached to the new account's
 * metadata as `signup_utm`, so the team can see which campaign brought an account.
 * Nothing is sent anywhere else, no cookie is set, and nothing is kept when there
 * were no UTM parameters.
 */

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
export type UtmKey = (typeof UTM_KEYS)[number];

export interface UtmRecord {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
  landing_path: string;
  captured_at: string;
}

export const UTM_STORAGE_KEY = 'hiriza.utm.v1';
export const UTM_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_LEN = 100;

/** Keep letters, digits and a few separators; cap the length. Empty becomes undefined. */
export function cleanUtmValue(raw: string | null): string | undefined {
  if (raw === null) return undefined;
  const v = raw.trim().replace(/[^\p{L}\p{N} ._+\-/:]/gu, '').slice(0, MAX_LEN).trim();
  return v.length > 0 ? v : undefined;
}

/** The UTM values in a query string, or null when there are none. */
export function parseUtm(search: string, path: string, now: Date = new Date()): UtmRecord | null {
  const params = new URLSearchParams(search);
  const record: UtmRecord = { landing_path: path.slice(0, 200) || '/', captured_at: now.toISOString() };
  let found = false;
  for (const key of UTM_KEYS) {
    const value = cleanUtmValue(params.get(key));
    if (value !== undefined) {
      record[key.slice(4) as 'source' | 'medium' | 'campaign' | 'term' | 'content'] = value;
      found = true;
    }
  }
  return found ? record : null;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** A stored record, or null when there is none, it is malformed or it is older than 30 days. */
export function readUtm(store: StorageLike | null = storage(), now: Date = new Date()): UtmRecord | null {
  if (!store) return null;
  try {
    const raw = store.getItem(UTM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UtmRecord;
    const at = Date.parse(parsed?.captured_at ?? '');
    if (!Number.isFinite(at) || now.getTime() - at > UTM_MAX_AGE_MS || now.getTime() < at - 60_000) {
      store.removeItem(UTM_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Record UTM values from the current address. First touch wins: an existing,
 * unexpired record is kept so a later internal link cannot overwrite the campaign.
 */
export function captureUtm(
  search: string,
  path: string,
  store: StorageLike | null = storage(),
  now: Date = new Date(),
): UtmRecord | null {
  const incoming = parseUtm(search, path, now);
  if (!incoming || !store) return readUtm(store, now);
  const existing = readUtm(store, now);
  if (existing) return existing;
  try {
    store.setItem(UTM_STORAGE_KEY, JSON.stringify(incoming));
  } catch {
    /* Storage full or blocked: attribution is optional. */
  }
  return incoming;
}

/** Metadata to merge into supabase.auth.signUp options.data. Empty when nothing was captured. */
export function utmSignupMetadata(store: StorageLike | null = storage(), now: Date = new Date()): { signup_utm?: UtmRecord } {
  const record = readUtm(store, now);
  return record ? { signup_utm: record } : {};
}
