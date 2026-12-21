import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('Hiriza release structure', () => {
  it('uses the Vite source entry declared in the HTML shell', () => {
    expect(read('index.html')).toContain('/src/main.tsx');
    expect(existsSync(resolve(root, 'src/main.tsx'))).toBe(true);
    for (const f of ['public/favicon.ico', 'public/apple-touch-icon.png', 'public/site.webmanifest', 'public/brand/hiriza-mark.png',
      'public/brand/hiriza-wordmark-light.png', 'public/brand/hiriza-wordmark-dark.png', 'public/brand/hiriza-logo-light.png', 'public/brand/hiriza-logo-dark.png']) {
      expect(existsSync(resolve(root, f)), f).toBe(true);
    }
    expect(read('index.html')).toContain('/site.webmanifest');
  });
  it('keeps the product name and current positioning', () => {
    expect(read('index.html')).toMatch(/<title>Hiriza/);
    // Trust Violet Pro landing (palette PDF p.1): "Learn. Grow. Get Hired." headline,
    // the company line kept in the footer, and the sample card still labelled as sample.
    const hero = read('src/pages/landing/Hero.tsx');
    expect(hero).toContain('Learn. Grow.');
    expect(hero).toContain('Get Hired.');
    expect(hero).toContain('Sample result, for illustration');
    expect(read('src/components/SiteFooter.tsx')).toContain('Build Careers. Power Ventures.');
    // Contact details shown in the footer.
    expect(read('src/components/SiteFooter.tsx')).toContain('+91 63530 79269');
    expect(read('src/components/SiteFooter.tsx')).toContain('hiriza.services@gmail.com');
  });
  it('self-hosts the Inter typeface so every device matches the design', () => {
    const css = read('src/index.css');
    for (const w of [400, 500, 600, 700, 800]) {
      expect(css).toContain(`url("/fonts/inter-${w}.woff")`);
      expect(existsSync(resolve(root, `public/fonts/inter-${w}.woff`))).toBe(true);
    }
    expect(css).toContain('--font-display: "Inter"');
    expect(read('index.html')).not.toContain('fonts.googleapis.com');
  });
  it('never writes per-frame scroll values to <html> or to large section roots', () => {
    // A custom property on the root restyles the whole page on every scroll frame.
    expect(read('src/components/ScrollProgress.tsx')).not.toContain('documentElement.style');
    expect(read('src/pages/landing/HowItWorks.tsx')).toContain('writeVar: false');
    expect(read('src/pages/landing/CareerTracks.tsx')).toContain('target: row');
    expect(read('src/index.css')).not.toMatch(/filter:\s*drop-shadow[^;]*;[^}]*}\s*\.route/);
  });
  it('keeps career tracks and skills in the admin catalogue, not in landing source', () => {
    expect(existsSync(resolve(root, 'src/config/tracks.ts'))).toBe(false);
    for (const f of ['CareerTracks.tsx', 'Faq.tsx', 'HowItWorks.tsx']) {
      const src = read(`src/pages/landing/${f}`);
      for (const name of ['AI/ML Engineer', 'Software Development Engineer', 'Data Science', 'VLSI Engineer', 'Cybersecurity Engineer', 'Verilog']) {
        expect(src).not.toContain(name);
      }
    }
    expect(read('src/pages/landing/CareerTracks.tsx')).toContain('getActiveCareerTrackCatalog');
    expect(read('supabase/migrations/0038_career_track_catalogue_admin.sql')).toContain('career_track.updated');
  });
  it('ships reduced-motion support and route animations, without scroll-triggered fades', () => {
    const css = read('src/index.css');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('@keyframes page-arrive');
    expect(css).toContain('.reveal[data-visible="true"] { opacity: 1; transform: none; }');
    expect(read('src/components/Reveal.tsx')).not.toContain('IntersectionObserver');
  });
  it('does not depend on experimental React ViewTransition exports', () => {
    const files = ['src/components/transitions/PageTransition.tsx', 'src/components/transitions/SharedTransition.tsx', 'src/components/transitions/DirectionalTransition.tsx'];
    for (const file of files) expect(read(file)).not.toMatch(/import\s*\{[^}]*ViewTransition/);
    expect(read('src/components/transitions/PageTransition.tsx')).toContain('data-navigation-direction={direction}');
  });
  it('includes the Supabase shared modules, Edge Functions, and ordered migrations used by active pages', () => {
    for (const file of [
      'supabase/functions/_shared/accountRules.ts',
      'supabase/functions/_shared/interview.ts',
      'supabase/functions/_shared/llm.ts',
      'supabase/functions/admin-create-user/index.ts',
      'supabase/functions/interview-turn/index.ts',
      'supabase/functions/score-ai-interview/index.ts',
      'supabase/migrations/0001_foundation.sql',
      'supabase/migrations/0007_voice_camera_integrity.sql',
    ]) expect(existsSync(resolve(root, file))).toBe(true);
  });
  it('keeps the npm scripts free of missing script targets', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.scripts['bundle:function']).toBeUndefined();
    expect(pkg.scripts.build).toContain('vite build');
    expect(pkg.scripts.test).toBe('vitest run');
  });
  it('keeps the Supabase browser configuration example free of real credentials', () => {
    const env = read('.env.example');
    expect(env).toContain('VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co');
    expect(env).toContain('YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY');
    expect(env).not.toMatch(/eyJ[a-zA-Z0-9_-]{20,}/);
  });
});
