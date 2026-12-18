import { describe, expect, it } from 'vitest';
import { progressFor } from './scrollProgress';
import { wheelPixels } from './smoothScroll';
import { clamp, lerp } from './ticker';

describe('progressFor', () => {
  it('pass: runs from entering at the bottom to leaving at the top', () => {
    expect(progressFor('pass', 800, 400, 800)).toBe(0);
    expect(progressFor('pass', -400, 400, 800)).toBe(1);
    expect(progressFor('pass', 200, 400, 800)).toBe(0.5);
  });
  it('pin: runs across the extra height of a sticky section', () => {
    expect(progressFor('pin', 10, 2400, 800)).toBe(0);
    expect(progressFor('pin', -800, 2400, 800)).toBe(0.5);
    expect(progressFor('pin', -5000, 2400, 800)).toBe(1);
    expect(progressFor('pin', -1, 600, 800)).toBe(1);
  });
  it('exit: grows as the element scrolls away', () => {
    expect(progressFor('exit', 0, 900, 800)).toBe(0);
    expect(progressFor('exit', -450, 900, 800)).toBe(0.5);
    expect(progressFor('exit', 100, 900, 800)).toBe(0);
  });
});

describe('wheelPixels', () => {
  it('converts lines and pages into pixels', () => {
    expect(wheelPixels(100, 0, 800)).toBe(100);
    expect(wheelPixels(3, 1, 800)).toBe(48);
    expect(wheelPixels(1, 2, 800)).toBe(800);
  });
});

describe('clamp and lerp', () => {
  it('behave as expected', () => {
    expect(clamp(2)).toBe(1);
    expect(clamp(-1)).toBe(0);
    expect(lerp(0, 10, 0.25)).toBe(2.5);
  });
});
