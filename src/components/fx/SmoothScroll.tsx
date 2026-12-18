import { useEffect } from 'react';
import { startSmoothScroll } from '../../lib/motion';

/** Turns on smooth wheel scrolling while the page that renders it is open. */
export function SmoothScroll() {
  useEffect(() => startSmoothScroll({ lerp: 0.11 }), []);
  return null;
}
