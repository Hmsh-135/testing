/**
 * Light / dark theme. The choice is stored per device; with no stored choice the
 * system setting decides (and is followed live). index.html applies the same rule
 * before the first paint, so pages never flash the wrong theme.
 */
export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'hiriza-theme';
const THEME_COLOR: Record<Theme, string> = { light: '#FFFFFF', dark: '#0D0F1E' };

export function storedTheme(): Theme | null {
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function currentTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/**
 * Applies a theme to the page. `animate` cross-fades the whole page from the old
 * colours to the new ones:
 *  - where the browser supports View Transitions (Chrome/Edge/Samsung Internet, Safari 18+),
 *    as one GPU cross-fade of two snapshots: smooth even on long pages and low-end phones;
 *  - elsewhere, as a short colour transition on every element.
 * With reduced motion the theme simply switches.
 */
export function applyTheme(theme: Theme, { animate = false }: { animate?: boolean } = {}): void {
  const root = document.documentElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const commit = () => {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (animate && !reduce && typeof doc.startViewTransition === 'function' && root.dataset.theme !== theme) {
    root.classList.add('theme-fading');
    const vt = doc.startViewTransition(commit);
    vt.finished.finally(() => root.classList.remove('theme-fading'));
  } else if (animate && !reduce) {
    root.classList.add('theme-switching');
    commit();
    window.setTimeout(() => root.classList.remove('theme-switching'), 420);
  } else {
    commit();
  }
  window.dispatchEvent(new CustomEvent<Theme>('hiriza-theme', { detail: theme }));
}

/** Saves and applies an explicit choice. */
export function setTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode: the choice still applies for this page view */
  }
  applyTheme(theme, { animate: true });
}

/** Follows the system setting while the person has not chosen a theme. Returns an unsubscribe. */
export function followSystemTheme(): () => void {
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (!mq) return () => {};
  const onChange = () => {
    if (storedTheme() === null) applyTheme(mq.matches ? 'dark' : 'light', { animate: true });
  };
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
