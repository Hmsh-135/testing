import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { finePointer, reducedMotion } from '../../lib/motion';

/**
 * A card that turns toward the pointer in 3D, with a light sheen that follows it and
 * lifted inner layers (React Bits "Tilted Card", written without a library).
 * Children marked `data-depth="40"` float that many pixels above the card.
 */
export function TiltCard({
  children,
  max = 10,
  className = '',
  ...rest
}: { children: ReactNode; max?: number; className?: string } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !finePointer()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      el.dataset.active = 'true';
    };
    const leave = () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.dataset.active = 'false';
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [max]);
  return (
    <div ref={ref} className={`tilt-card ${className}`.trim()} data-active="false" {...rest}>
      <div className="tilt-card-body">{children}</div>
      <span className="tilt-card-sheen" aria-hidden="true" />
    </div>
  );
}
