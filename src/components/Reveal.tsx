import type { ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Section wrapper. Content is shown as soon as the page renders: sections do not
 * fade in on scroll, so reading never waits on an animation and nothing is hidden
 * from people who scroll quickly, print, or use reduced motion.
 */
export function Reveal({ children, className = '' }: RevealProps) {
  return (
    <div className={`reveal ${className}`.trim()} data-visible="true">
      {children}
    </div>
  );
}
