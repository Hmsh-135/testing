import { Fragment, type CSSProperties, type ElementType } from 'react';

/**
 * Headline whose letters rise into place once, on load, chained with a short stagger
 * (React Bits "Split Text", written without a library). Screen readers get the plain
 * text; the split letters are decorative.
 */
export function SplitText({
  text,
  as: Tag = 'span',
  className = '',
  start = 0,
  step = 28,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  /** Delay before the first letter, in ms. */
  start?: number;
  /** Delay between letters, in ms. */
  step?: number;
}) {
  let index = 0;
  const words = text.split(' ');
  return (
    <Tag className={`split ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <Fragment key={w}>
            <span className="split-word">
              {Array.from(word).map((ch, c) => {
                const delay = start + index++ * step;
                return (
                  <span key={c} className="split-char" style={{ '--d': `${delay}ms` } as CSSProperties}>
                    {ch}
                  </span>
                );
              })}
            </span>
            {w < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
