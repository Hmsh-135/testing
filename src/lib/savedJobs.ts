import { useCallback, useSyncExternalStore } from 'react';

/**
 * Jobs a candidate has saved for later. Kept in this browser only, per signed-in
 * user, so two people sharing a computer never see each other's list. The job
 * itself is always re-read from the server when opened.
 */
export interface SavedJob {
  id: string;
  title: string;
  org: string;
  savedAt: string;
}

export const SAVED_JOBS_LIMIT = 50;
const PREFIX = 'hiriza.savedJobs.v1:';
const UUIDISH = /^[0-9a-f-]{8,64}$/i;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function storage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function storageKey(userId: string): string {
  return PREFIX + userId;
}

/** Valid entries only, newest first, no duplicates, at most the limit. */
export function normalizeSaved(raw: unknown): SavedJob[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SavedJob[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { id, title, org, savedAt } = item as Record<string, unknown>;
    if (typeof id !== 'string' || !UUIDISH.test(id) || seen.has(id)) continue;
    if (typeof title !== 'string' || typeof savedAt !== 'string' || !Number.isFinite(Date.parse(savedAt))) continue;
    seen.add(id);
    out.push({ id, title: title.slice(0, 160), org: typeof org === 'string' ? org.slice(0, 120) : '', savedAt });
  }
  out.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
  return out.slice(0, SAVED_JOBS_LIMIT);
}

export function readSaved(userId: string | null, store: StorageLike | null = storage()): SavedJob[] {
  if (!userId || !store) return [];
  try {
    return normalizeSaved(JSON.parse(store.getItem(storageKey(userId)) ?? '[]'));
  } catch {
    return [];
  }
}

/** Adds the job when it is not saved, removes it when it is. Returns the new list. */
export function toggleSaved(
  list: SavedJob[],
  job: { id: string; title: string; org: string },
  now: Date = new Date(),
): SavedJob[] {
  if (list.some((j) => j.id === job.id)) return list.filter((j) => j.id !== job.id);
  return normalizeSaved([{ ...job, savedAt: now.toISOString() }, ...list]);
}

// --- React binding -------------------------------------------------------

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: SavedJob[] }>();
const EMPTY: SavedJob[] = [];

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith(PREFIX)) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function snapshot(userId: string | null): SavedJob[] {
  const store = storage();
  if (!userId || !store) return EMPTY;
  let raw: string | null = null;
  try {
    raw = store.getItem(storageKey(userId));
  } catch {
    return EMPTY;
  }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  const value = readSaved(userId, store);
  cache.set(userId, { raw, value });
  return value;
}

export function useSavedJobs(userId: string | null) {
  const saved = useSyncExternalStore(subscribe, () => snapshot(userId), () => EMPTY);
  const toggle = useCallback(
    (job: { id: string; title: string; org: string }) => {
      const store = storage();
      if (!userId || !store) return;
      try {
        store.setItem(storageKey(userId), JSON.stringify(toggleSaved(readSaved(userId, store), job)));
      } catch {
        return;
      }
      listeners.forEach((l) => l());
    },
    [userId],
  );
  const isSaved = useCallback((id: string) => saved.some((j) => j.id === id), [saved]);
  return { saved, toggle, isSaved };
}
