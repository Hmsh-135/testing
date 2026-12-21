import { useEffect, useRef } from 'react';

/**
 * Thin reading-progress bar under the header. The bar's own transform is updated once per
 * frame while scrolling. It deliberately does not set a CSS variable on <html>: a custom
 * property on the root is inherited by every element, so changing it restyles the whole
 * page on every scroll frame, which made heavy sections such as the journey map stutter.
 */
export function ScrollProgress() {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const root = document.documentElement;
    let frame = 0;
    let last = -1;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const scrollable = root.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        const rounded = Math.round(progress * 1000) / 1000;
        if (rounded === last) return;
        last = rounded;
        el.style.transform = `scaleX(${rounded})`;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return <span ref={bar} className="scroll-progress" aria-hidden="true" />;
}
