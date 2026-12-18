import { clamp, finePointer, reducedMotion } from './ticker';

/**
 * Smooth wheel scrolling in the spirit of Lenis: the wheel sets a target and the page
 * eases toward it each frame. The browser still owns the scroll position, so keyboard
 * scrolling, the scrollbar, find-in-page, anchors and assistive technology work as usual.
 *
 * Off for touch screens (native momentum is already smooth), for reduced motion, while
 * zooming (Ctrl + wheel), and inside any element that can scroll on its own.
 */
export interface SmoothScrollOptions {
  /** 0–1: share of the remaining distance covered each frame. Lower is smoother. */
  lerp?: number;
  wheelMultiplier?: number;
}

/** Wheel delta in pixels, whatever unit the device reported. */
export function wheelPixels(deltaY: number, deltaMode: number, viewport: number): number {
  if (deltaMode === 1) return deltaY * 16;
  if (deltaMode === 2) return deltaY * viewport;
  return deltaY;
}

/** Does `el` (or an ancestor below the page) scroll in this direction by itself? */
export function scrollsItself(el: Element | null, deltaY: number): boolean {
  for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    if (node instanceof HTMLElement && node.dataset.lenisPrevent !== undefined) return true;
    const style = getComputedStyle(node);
    if (!/(auto|scroll)/.test(style.overflowY)) continue;
    if (node.scrollHeight <= node.clientHeight + 1) continue;
    if (deltaY < 0 && node.scrollTop > 0) return true;
    if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
  }
  return false;
}

export function startSmoothScroll({ lerp: ease = 0.12, wheelMultiplier = 1 }: SmoothScrollOptions = {}): () => void {
  if (typeof window === 'undefined' || reducedMotion() || !finePointer()) return () => undefined;
  const root = document.documentElement;
  let target = window.scrollY;
  let current = window.scrollY;
  let frame = 0;
  let ours = false;

  const max = () => root.scrollHeight - window.innerHeight;

  const step = () => {
    current += (target - current) * ease;
    if (Math.abs(target - current) < 0.5) current = target;
    ours = true;
    window.scrollTo({ top: current, behavior: 'instant' });
    frame = current === target ? 0 : window.requestAnimationFrame(step);
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (scrollsItself(e.target as Element, e.deltaY)) return;
    if ((e.target as Element)?.closest?.('dialog[open], [role="dialog"], [aria-modal="true"]')) return; // dialogs scroll natively
    if (document.body.style.overflow === 'hidden') return; // a dialog has locked the page
    e.preventDefault();
    if (!frame) current = window.scrollY;
    target = clamp(target + wheelPixels(e.deltaY, e.deltaMode, window.innerHeight) * wheelMultiplier, 0, max());
    if (!frame) frame = window.requestAnimationFrame(step);
  };

  // Any scroll we did not cause (keys, scrollbar, anchor, focus) resets the target.
  const onScroll = () => {
    if (ours) {
      ours = false;
      return;
    }
    // Someone else moved the page (scrollbar, keys, find, a script): stop easing and follow.
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    target = current = window.scrollY;
  };
  const onKey = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    target = current = window.scrollY;
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onKey);
  root.dataset.smoothScroll = 'true';
  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pointerdown', onKey);
    delete root.dataset.smoothScroll;
  };
}
