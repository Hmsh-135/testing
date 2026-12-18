import { useEffect, useRef, type ReactNode } from 'react';
import { every, reducedMotion, scrollVelocity } from '../../lib/motion';

/**
 * A ribbon of words that drifts sideways and speeds up, slows down and leans with the
 * page's scroll speed (React Bits "Scroll Velocity", written without a library).
 * It stops when off screen, and stands still for reduced motion.
 */
export function VelocityRibbon({
  children,
  speed = 0.04,
  reverse = false,
  label,
}: {
  children: ReactNode;
  /** Base drift in pixels per millisecond. */
  speed?: number;
  reverse?: boolean;
  label: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr || reducedMotion()) return;
    let x = 0;
    let last = 0;
    let skew = 0;
    let stop: (() => void) | null = null;
    const dir = reverse ? 1 : -1;
    const run = () => {
      stop = every((t) => {
        const dt = last ? Math.min(48, t - last) : 16;
        last = t;
        const v = scrollVelocity();
        const boost = 1 + Math.min(6, Math.abs(v) * 2.2);
        const flip = v < -0.05 ? -1 : 1;
        x += dir * flip * speed * boost * dt;
        const half = tr.scrollWidth / 2;
        if (half > 0) x = ((x % half) + half) % half - half;
        skew += (Math.max(-8, Math.min(8, v * -6)) - skew) * 0.12;
        tr.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
      });
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stop) run();
      else if (!entry.isIntersecting && stop) {
        stop();
        stop = null;
        last = 0;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [speed, reverse]);

  return (
    <div ref={root} className="ribbon" role="group" aria-label={label}>
      <div ref={track} className="ribbon-track">
        <div className="ribbon-set">{children}</div>
        <div className="ribbon-set" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
