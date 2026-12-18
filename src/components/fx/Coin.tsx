import type { CSSProperties } from 'react';

/**
 * The Hiriza "H" as a solid 3D token: two faces and a stacked rim give it real
 * thickness. It turns with the `--spin` variable its parent sets (scroll-linked).
 */
export function Coin({ size = 96, className = '', style }: { size?: number; className?: string; style?: CSSProperties }) {
  const rim = Array.from({ length: 10 });
  return (
    <span className={`coin ${className}`.trim()} style={{ '--coin': `${size}px`, ...style } as CSSProperties} aria-hidden="true">
      <span className="coin-body">
        {rim.map((_, i) => (
          <span key={i} className="coin-rim" style={{ '--z': `${(i - rim.length / 2) * 1.1}px` } as CSSProperties} />
        ))}
        <span className="coin-face coin-front"><CoinMark /></span>
        <span className="coin-face coin-back"><CoinMark /></span>
      </span>
    </span>
  );
}

function CoinMark() {
  return (
    <svg viewBox="0 0 64 64" width="56%" height="56%">
      <path d="M18 14h9v14h10V14h9v36h-9V36H27v14h-9z" fill="#fff" />
    </svg>
  );
}
