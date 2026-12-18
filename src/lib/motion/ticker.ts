/**
 * One shared animation clock for every scroll-linked effect (the role GSAP's ticker
 * plays). Work runs once per frame and only while something has asked for it.
 */
type Job = (time: number) => void;

const jobs = new Set<Job>();
let frame = 0;

/** Run `job` on the next animation frame (deduplicated per frame). */
export function requestTick(job: Job): void {
  if (typeof window === 'undefined') return;
  jobs.add(job);
  if (!frame) frame = window.requestAnimationFrame((t) => {
    const run = Array.from(jobs);
    jobs.clear();
    frame = 0;
    for (const j of run) j(t);
  });
}

/** Keep running `job` every frame until the returned function is called. */
export function every(job: Job): () => void {
  if (typeof window === 'undefined') return () => undefined;
  let alive = true;
  const step = (t: number) => {
    if (!alive) return;
    job(t);
    window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
  return () => {
    alive = false;
  };
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** True when the visitor asked for less motion. */
export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** True for mouse or trackpad users (hover and a fine pointer). */
export function finePointer(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
}
