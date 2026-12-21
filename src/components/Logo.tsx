/**
 * Hiriza brand marks, from the official logo files (public/brand).
 *
 *   LogoMark   the gradient "H" with the rising arrow, on transparency.
 *   Logo       mark + "HIRIZA" wordmark, for headers. The wordmark has a navy version
 *              for light surfaces and a near-white version for dark ones; the active
 *              theme (or `tone`) decides which one shows, so the logo never flashes.
 *   LogoFull   the stacked logo with the "Learn Today, Lead Tomorrow" line (footer).
 *   LogoGlyph  the white "H" alone, for brand-gradient chips (coin, map pin).
 */

type Tone = 'auto' | 'light' | 'dark';

/** Light/dark image pair. `tone` forces one: "dark" means "sits on a dark surface". */
function ThemedImg({ light, dark, alt, className, height, tone }: { light: string; dark: string; alt: string; className?: string; height: number; tone: Tone }) {
  if (tone !== 'auto') {
    return <img src={tone === 'dark' ? dark : light} alt={alt} height={height} className={className} style={{ height }} decoding="async" />;
  }
  return (
    <>
      <img src={light} alt={alt} height={height} className={`${className ?? ''} logo-on-light`} style={{ height }} decoding="async" />
      <img src={dark} alt="" aria-hidden="true" height={height} className={`${className ?? ''} logo-on-dark`} style={{ height }} decoding="async" />
    </>
  );
}

export function LogoMark({ size = 34 }: { size?: number }) {
  return <img src="/brand/hiriza-mark.png" alt="" aria-hidden="true" width={Math.round(size * 1.17)} height={size} className="logo-mark shrink-0" style={{ height: size, width: 'auto' }} decoding="async" />;
}

interface LogoProps {
  /** @deprecated use tone="dark". Kept so older call sites keep working. */
  light?: boolean;
  tone?: Tone;
  sharedName?: string;
  size?: 'sm' | 'md';
}

export function Logo({ light = false, tone, sharedName, size = 'md' }: LogoProps) {
  const t: Tone = tone ?? (light ? 'dark' : 'auto');
  const markH = size === 'sm' ? 26 : 32;
  const wordH = size === 'sm' ? 14 : 17;
  return (
    <span className="logo inline-flex items-center gap-2" data-shared-element={sharedName}>
      <LogoMark size={markH} />
      <ThemedImg light="/brand/hiriza-wordmark-light.png" dark="/brand/hiriza-wordmark-dark.png" alt="Hiriza" height={wordH} className="logo-word" tone={t} />
    </span>
  );
}

export function LogoFull({ height = 120, tone = 'auto' }: { height?: number; tone?: Tone }) {
  return <ThemedImg light="/brand/hiriza-logo-light.png" dark="/brand/hiriza-logo-dark.png" alt="Hiriza: Learn Today, Lead Tomorrow" height={height} className="logo-full" tone={tone} />;
}

export function LogoGlyph({ className = '' }: { className?: string }) {
  return <img src="/brand/hiriza-glyph-white.png" alt="" aria-hidden="true" className={`logo-glyph ${className}`.trim()} decoding="async" draggable={false} />;
}
