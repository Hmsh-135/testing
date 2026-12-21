import { COUNTRIES } from '../data/countries';

/**
 * Country and first-level region data for the location pickers.
 * Countries are bundled (small); each country's regions load on demand from
 * /data/regions/<ISO>.json and are cached for the page's lifetime.
 * Values are stored as English names (the existing database columns are text).
 */

export interface Country {
  code: string;
  name: string;
  /** Field label for its regions ("State / union territory", "Province" ...). Absent when no region data exists. */
  regionLabel?: string;
}

export interface LocationValue {
  country: string;
  state: string;
  city: string;
}

export const EMPTY_LOCATION: LocationValue = { country: '', state: '', city: '' };

export const COUNTRY_LIST: Country[] = COUNTRIES.map(([code, name, regionLabel]) => ({ code, name, regionLabel }));

/** Lowercase, accents removed, punctuation collapsed: for matching what people type. */
export function foldText(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Common ways people write a country that differ from its listed name. */
const ALIASES: Record<string, string> = {
  usa: 'US', 'u s a': 'US', us: 'US', america: 'US', 'united states of america': 'US',
  uk: 'GB', 'u k': 'GB', 'great britain': 'GB', britain: 'GB', england: 'GB',
  uae: 'AE', emirates: 'AE', bharat: 'IN', 'republic of india': 'IN',
  'korea': 'KR', 'republic of korea': 'KR', 'czech republic': 'CZ', holland: 'NL', burma: 'MM',
  'ivory coast': 'CI', russia: 'RU', 'russian federation': 'RU', vietnam: 'VN', 'viet nam': 'VN',
};

const byFolded = new Map<string, Country>();
const byCode = new Map<string, Country>();
for (const c of COUNTRY_LIST) {
  byFolded.set(foldText(c.name), c);
  byCode.set(c.code, c);
}

/** Finds a country by its name, ISO code or a common alias. */
export function findCountry(input: string | null | undefined): Country | null {
  if (!input) return null;
  const raw = input.trim();
  if (raw.length === 2 && byCode.has(raw.toUpperCase())) return byCode.get(raw.toUpperCase()) ?? null;
  const f = foldText(raw);
  if (!f) return null;
  const direct = byFolded.get(f);
  if (direct) return direct;
  const alias = ALIASES[f];
  return alias ? byCode.get(alias) ?? null : null;
}

const regionCache = new Map<string, Promise<string[]>>();

/** Region names for a country, A to Z. Resolves to [] when the country has no region data. */
export function loadRegions(countryCode: string): Promise<string[]> {
  const code = countryCode.toUpperCase();
  const country = byCode.get(code);
  if (!country?.regionLabel) return Promise.resolve([]);
  let p = regionCache.get(code);
  if (!p) {
    p = fetch(`/data/regions/${code}.json`, { credentials: 'omit' })
      .then((r) => {
        if (!r.ok) throw new Error(`Region list for ${code} returned ${r.status}`);
        return r.json() as Promise<{ regions: [string, string][] }>;
      })
      .then((j) => j.regions.map(([, name]) => name));
    // A failed download is not cached, so the next attempt can succeed.
    p.catch(() => regionCache.delete(code));
    regionCache.set(code, p);
  }
  return p;
}

/** "City, State, Country", skipping empty parts. */
export function formatLocation(v: Partial<LocationValue>): string {
  return [v.city, v.state, v.country].map((s) => (s ?? '').trim()).filter(Boolean).join(', ');
}

/**
 * Best-effort split of a saved free-text location ("Pune, Maharashtra, India") into
 * parts, so older profiles open in the pickers. A last part that is not a known
 * country keeps the whole text as the city, so nothing typed earlier is lost.
 */
export function parseLocation(text: string | null | undefined): LocationValue {
  const parts = (text ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return { ...EMPTY_LOCATION };
  const country = findCountry(parts[parts.length - 1]);
  if (!country) return { country: '', state: '', city: parts.join(', ') };
  const rest = parts.slice(0, -1);
  if (rest.length === 0) return { country: country.name, state: '', city: '' };
  if (rest.length === 1) return { country: country.name, state: '', city: rest[0] };
  return { country: country.name, state: rest[rest.length - 1], city: rest.slice(0, -1).join(', ') };
}

/**
 * Options that contain every typed word, ranked: exact match, then names that start
 * with the text, then names with a word that starts with it, then the rest.
 */
export function filterOptions(options: readonly string[], query: string, limit = 80): string[] {
  const q = foldText(query);
  if (!q) return options.slice(0, limit);
  const words = q.split(' ');
  const tiers: string[][] = [[], [], [], []];
  for (const o of options) {
    const f = foldText(o);
    if (!words.every((w) => f.includes(w))) continue;
    const tier = f === q ? 0 : f.startsWith(q) ? 1 : f.split(' ').some((part) => part.startsWith(words[0])) ? 2 : 3;
    tiers[tier].push(o);
  }
  return tiers.flat().slice(0, limit);
}
