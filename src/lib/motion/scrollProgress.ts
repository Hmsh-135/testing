import { useEffect, type RefObject } from 'react';
import { clamp, requestTick } from './ticker';

/**
 * Scroll-linked progress in the manner of GSAP ScrollTrigger, without hiding content:
 * the element receives a CSS variable (default `--p`) from 0 to 1 and the stylesheet
 * decides what moves. Nothing re-renders React on scroll.
 *
 * mode "pass": 0 when the element's top meets the viewport bottom, 1 when its bottom
 *              leaves the viewport top.
 * mode "pin":  for a tall section with a sticky child: 0 when the section's top reaches
 *              the viewport top, 1 when its bottom reaches the viewport bottom.
 * mode "exit": 0 while the element's top is at or below the viewport top, 1 once the
 *              element has scrolled fully out of view (used for the hero).
 */
export type ProgressMode = 'pass' | 'pin' | 'exit';

export function progressFor(mode: ProgressMode, top: number, height: number, viewport: number): number {
  if (mode === 'pin') return height <= viewport ? (top <= 0 ? 1 : 0) : clamp(-top / (height - viewport));
  if (mode === 'exit') return clamp(-top / Math.max(1, height));
  return clamp((viewport - top) / (viewport + height));
}

interface Entry {
  el: HTMLElement;
  /** Where the CSS variable is written; null when only onChange is wanted. */
  target: HTMLElement | null;
  mode: ProgressMode;
  name: string;
  last: number;
  onChange?: (p: number) => void;
}

const entries = new Set<Entry>();
let listening = false;
let lastY = 0;
let lastT = 0;
let velocity = 0;

function measure(time: number) {
  const vh = window.innerHeight;
  const y = window.scrollY;
  if (lastT) {
    const dt = Math.max(1, time - lastT);
    velocity = velocity * 0.6 + ((y - lastY) / dt) * 0.4;
  }
  lastY = y;
  lastT = time;
  for (const e of entries) {
    const r = e.el.getBoundingClientRect();
    const p = Math.round(progressFor(e.mode, r.top, r.height, vh) * 1000) / 1000;
    if (p !== e.last) {
      e.last = p;
      // Writing a custom property restyles the whole subtree under the target, so it is
      // written only where the stylesheet reads it (or not at all).
      e.target?.style.setProperty(e.name, String(p));
      e.onChange?.(p);
    }
  }
}

const schedule = () => requestTick(measure);

function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
}
function unlisten() {
  if (!listening || entries.size > 0) return;
  listening = false;
  window.removeEventListener('scroll', schedule);
  window.removeEventListener('resize', schedule);
}

/** Smoothed scroll speed in pixels per millisecond (positive when scrolling down). */
export function scrollVelocity(): number {
  return velocity;
}

export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  {
    mode = 'pass',
    name = '--p',
    onChange,
    target,
    writeVar = true,
  }: {
    mode?: ProgressMode;
    name?: string;
    onChange?: (p: number) => void;
    /** Element that receives the CSS variable; defaults to the measured element. */
    target?: RefObject<HTMLElement | null>;
    /** Set false when the stylesheet does not use the variable (saves a subtree restyle per frame). */
    writeVar?: boolean;
  } = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const out = writeVar ? (target?.current ?? el) : null;
    const entry: Entry = { el, target: out, mode, name, last: -1, onChange };
    entries.add(entry);
    listen();
    schedule();
    return () => {
      entries.delete(entry);
      out?.style.removeProperty(name);
      unlisten();
    };
  }, [ref, target, writeVar, mode, name, onChange]);
}
