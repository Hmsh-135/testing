import { useEffect, useState } from 'react';
import { currentTheme, followSystemTheme, setTheme, type Theme } from '../lib/theme';

/**
 * Light/dark switch. A real button with a state the screen reader announces
 * (aria-pressed = dark theme on). Every instance stays in sync through the
 * "hiriza-theme" event, so the header and a sidebar never disagree.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, setLocal] = useState<Theme>('light');

  useEffect(() => {
    setLocal(currentTheme());
    const onTheme = (e: Event) => setLocal((e as CustomEvent<Theme>).detail);
    window.addEventListener('hiriza-theme', onTheme);
    const stop = followSystemTheme();
    return () => {
      window.removeEventListener('hiriza-theme', onTheme);
      stop();
    };
  }, []);

  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
      data-theme-state={theme}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <svg className="theme-toggle-icon theme-toggle-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
      </svg>
      <svg className="theme-toggle-icon theme-toggle-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.6 6.6 0 0 0 10.7 10.7z" />
      </svg>
    </button>
  );
}
