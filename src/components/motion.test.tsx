import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeartToggle, HoldToConfirm, RollingNumber, Swap, magneticOffset, tiltFromVelocity } from './motion';

describe('magneticOffset', () => {
  it('pulls toward the pointer by the strength factor', () => {
    expect(magneticOffset(20, -10, 0.25, 8)).toEqual({ x: 5, y: -2.5 });
  });
  it('never travels further than the cap', () => {
    expect(magneticOffset(400, -400, 0.25, 8)).toEqual({ x: 8, y: -8 });
  });
});

describe('tiltFromVelocity', () => {
  it('leans with the direction of travel', () => {
    const t = tiltFromVelocity(0.5, 0, 6);
    expect(t.y).toBe(2);
    expect(t.x === 0).toBe(true);
    expect(tiltFromVelocity(0, 0.5, 6).x).toBe(-2);
  });
  it('caps fast flicks', () => {
    expect(tiltFromVelocity(10, -10, 6)).toEqual({ x: 6, y: 6 });
  });
});

describe('RollingNumber', () => {
  it('keeps the readable value for assistive technology and rolls each digit', () => {
    const html = renderToStaticMarkup(<RollingNumber value={1204} />);
    expect(html).toContain('<span class="sr-only">1204</span>');
    expect((html.match(/class="roll-digit"/g) ?? []).length).toBe(4);
    expect(html).toContain('--d:2');
  });
  it('passes non-digits through unchanged', () => {
    const html = renderToStaticMarkup(<RollingNumber value="45%" />);
    expect(html).toContain('>%</span>');
    expect((html.match(/class="roll-digit"/g) ?? []).length).toBe(2);
  });
});

describe('Swap', () => {
  it('shows one state and hides the other from assistive technology', () => {
    const html = renderToStaticMarkup(<Swap show="b" a="Copy" b="Copied" />);
    expect(html).toContain('<span data-shown="false" aria-hidden="true">Copy</span>');
    expect(html).toContain('<span data-shown="true" aria-hidden="false">Copied</span>');
  });
});

describe('HoldToConfirm', () => {
  it('renders a button that is not a form submit and starts empty', () => {
    const html = renderToStaticMarkup(<HoldToConfirm onConfirm={() => undefined}>Remove</HoldToConfirm>);
    expect(html).toContain('type="button"');
    expect(html).toContain('data-holding="false"');
    expect(html).toContain('--hold:0');
    expect(html).toContain('>Remove</button>');
  });
});

describe('HeartToggle', () => {
  it('names the job and exposes the saved state', () => {
    const off = renderToStaticMarkup(<HeartToggle saved={false} label="Data Analyst" onToggle={() => undefined} />);
    expect(off).toContain('aria-pressed="false"');
    expect(off).toContain('aria-label="Save Data Analyst"');
    const on = renderToStaticMarkup(<HeartToggle saved label="Data Analyst" onToggle={() => undefined} />);
    expect(on).toContain('aria-label="Remove Data Analyst from saved jobs"');
  });
});
