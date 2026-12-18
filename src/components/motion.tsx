import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';

/* ===========================================================================
   Small interaction primitives shared by every page. Each one respects
   prefers-reduced-motion and only uses hover effects on devices that can hover.
   =========================================================================== */

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function canHover(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
}

// ---------------------------------------------------------------------------
// Swap: two states in the same spot, cross-faded with a slight blur
// ---------------------------------------------------------------------------

export function Swap({ show, a, b, className = '' }: { show: 'a' | 'b'; a: ReactNode; b: ReactNode; className?: string }) {
  return (
    <span className={`swap ${className}`.trim()}>
      <span data-shown={show === 'a'} aria-hidden={show !== 'a'}>{a}</span>
      <span data-shown={show === 'b'} aria-hidden={show !== 'b'}>{b}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Magnetic: the element drifts a few pixels toward the pointer
// ---------------------------------------------------------------------------

/** Clamp the pull so the element never travels more than `max` pixels. */
export function magneticOffset(dx: number, dy: number, strength = 0.25, max = 8): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-max, Math.min(max, v * strength));
  return { x: Math.round(clamp(dx) * 10) / 10, y: Math.round(clamp(dy) * 10) / 10 };
}

export function useMagnetic<T extends HTMLElement>(strength = 0.25, max = 8) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || !canHover()) return;
    node.classList.add('magnetic');
    const onMove = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      const o = magneticOffset(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), strength, max);
      node.style.setProperty('--mx', `${o.x}px`);
      node.style.setProperty('--my', `${o.y}px`);
    };
    const onLeave = () => {
      node.style.setProperty('--mx', '0px');
      node.style.setProperty('--my', '0px');
    };
    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
      node.classList.remove('magnetic');
    };
  }, [strength, max]);
  return ref;
}

// ---------------------------------------------------------------------------
// Velocity tilt: lean in the direction of travel, proportional to speed
// ---------------------------------------------------------------------------

/** Pointer speed (px per ms) mapped to a tilt in degrees, capped at `max`. */
export function tiltFromVelocity(vx: number, vy: number, max = 6): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-max, Math.min(max, v));
  return { x: Math.round(clamp(-vy * 4) * 100) / 100, y: Math.round(clamp(vx * 4) * 100) / 100 };
}

export function useVelocityTilt<T extends HTMLElement>(max = 6) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion() || !canHover()) return;
    let last: { x: number; y: number; t: number } | null = null;
    let settle = 0;
    const reset = () => {
      node.dataset.moving = 'false';
      node.style.setProperty('--tilt-x', '0deg');
      node.style.setProperty('--tilt-y', '0deg');
    };
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      if (last && now > last.t) {
        const dt = now - last.t;
        const t = tiltFromVelocity((e.clientX - last.x) / dt, (e.clientY - last.y) / dt, max);
        node.dataset.moving = 'true';
        node.style.setProperty('--tilt-x', `${t.x}deg`);
        node.style.setProperty('--tilt-y', `${t.y}deg`);
      }
      last = { x: e.clientX, y: e.clientY, t: now };
      window.clearTimeout(settle);
      settle = window.setTimeout(reset, 90);
    };
    const onLeave = () => {
      last = null;
      window.clearTimeout(settle);
      reset();
    };
    node.classList.add('tilt');
    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      window.clearTimeout(settle);
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
      node.classList.remove('tilt');
    };
  }, [max]);
  return ref;
}

// ---------------------------------------------------------------------------
// Rolling number: digits roll to their new value instead of swapping
// ---------------------------------------------------------------------------

export function RollingNumber({ value, className = '' }: { value: number | string; className?: string }) {
  const text = String(value);
  return (
    <span className={`roll ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      {text.split('').map((ch, i) => {
        const d = ch.charCodeAt(0) - 48;
        if (d < 0 || d > 9) return <span key={`c${i}`} aria-hidden="true">{ch}</span>;
        return (
          <span key={`d${text.length - i}`} className="roll-digit" aria-hidden="true">
            <span className="roll-strip" style={{ '--d': d } as CSSProperties}>
              {DIGITS.map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

// ---------------------------------------------------------------------------
// Glide: measure the selected item so one indicator can slide between items
// ---------------------------------------------------------------------------

export function useGlide(container: RefObject<HTMLElement | null>, selector: string, dep: unknown) {
  const [style, setStyle] = useState<{ x: number; w: number } | null>(null);
  const measure = useCallback(() => {
    const root = container.current;
    const active = root?.querySelector<HTMLElement>(selector);
    if (!root || !active) return setStyle(null);
    setStyle({ x: active.offsetLeft, w: active.offsetWidth });
  }, [container, selector]);
  useIsoLayoutEffect(() => { measure(); }, [measure, dep]);
  useEffect(() => {
    const root = container.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    return () => ro.disconnect();
  }, [container, measure]);
  return style;
}

// ---------------------------------------------------------------------------
// Hold to confirm: press and hold (pointer, Space or Enter) for `ms`
// ---------------------------------------------------------------------------

export function HoldToConfirm({
  onConfirm,
  ms = 1000,
  className = 'btn-danger',
  disabled,
  children,
  ...rest
}: {
  onConfirm: () => void;
  ms?: number;
  className?: string;
  disabled?: boolean;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'className' | 'children' | 'disabled'>) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const fired = useRef(false);
  const viaKey = useRef(false);
  const duration = prefersReducedMotion() ? Math.min(ms, 600) : ms;

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    setHolding(false);
  }, []);
  const start = useCallback(() => {
    if (disabled) return;
    fired.current = false;
    setHolding(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      fired.current = true;
      setHolding(false);
      onConfirm();
    }, duration);
  }, [disabled, duration, onConfirm]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      className={`${className} hold-btn btn btn-sm`}
      data-holding={holding}
      style={{ '--hold': holding ? 1 : 0, '--hold-ms': `${duration}ms` } as CSSProperties}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        viaKey.current = false;
        start();
      }}
      onClick={(e) => {
        // Assistive technology "clicks" without pointer or key events (detail 0)
        // and cannot hold, so it confirms directly; it already had to reach this dialog.
        if (viaKey.current) {
          viaKey.current = false;
          return;
        }
        if (e.detail === 0 && !holding && !fired.current && !disabled) onConfirm();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onKeyDown={(e: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          viaKey.current = true;
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          stop();
        }
      }}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Liquid heart: save toggle that fills like liquid, droplets leave on an arc
// ---------------------------------------------------------------------------

const HEART = 'M12 20.5s-7.5-4.6-9.4-9.2C1.4 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.8 0 5.6 3.9 4.4 6.8-1.9 4.6-9.4 9.2-9.4 9.2z';

export function HeartToggle({
  saved,
  onToggle,
  label,
}: {
  saved: boolean;
  onToggle: () => void;
  /** What is being saved, for the accessible name: "Save Data Analyst". */
  label: string;
}) {
  const [pop, setPop] = useState(false);
  const clipId = `heart-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <button
      type="button"
      className="heart-btn"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${label} from saved jobs` : `Save ${label}`}
      data-pop={pop}
      onClick={() => {
        if (!saved) setPop(true);
        onToggle();
      }}
      onAnimationEnd={(e) => {
        if ((e.target as Element).classList.contains('heart-shape')) setPop(false);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id={clipId}><path d={HEART} /></clipPath>
        </defs>
        <g className="heart-shape">
          <g clipPath={`url(#${clipId})`}>
            <g className="heart-fill">
              <path className="heart-wave" d="M-12 6 q3 -2 6 0 t6 0 t6 0 t6 0 t6 0 t6 0 V26 H-12 Z" fill="currentColor" />
            </g>
          </g>
          <path d={HEART} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
        <circle className="heart-drop" cx="12" cy="3" r="1.3" fill="currentColor" style={{ '--a0': '-30deg', '--a1': '-70deg' } as CSSProperties} />
        <circle className="heart-drop" cx="12" cy="3" r="1.1" fill="currentColor" style={{ '--a0': '0deg', '--a1': '15deg' } as CSSProperties} />
        <circle className="heart-drop" cx="12" cy="3" r="1.3" fill="currentColor" style={{ '--a0': '30deg', '--a1': '70deg' } as CSSProperties} />
      </svg>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Password field with a show/hide toggle whose icons blur into each other
// ---------------------------------------------------------------------------

export function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}
