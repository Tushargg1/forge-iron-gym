import type { CSSProperties, ReactNode } from 'react';

interface MarqueeProps {
  className?: string;
  reverse?: boolean;
  pauseOnHover?: boolean;
  vertical?: boolean;
  repeat?: number;
  duration?: string;
  gap?: string;
  children: ReactNode;
}

/**
 * Magic UI-style infinite Marquee component.
 * Uses CSS variables (--duration, --gap) and repeated tracks for seamless looping.
 */
export default function Marquee({
  className = '',
  reverse = false,
  pauseOnHover = false,
  vertical = false,
  repeat = 4,
  duration = '36s',
  gap = '16px',
  children,
}: MarqueeProps) {
  const style = {
    '--marquee-duration': duration,
    '--marquee-gap': gap,
  } as CSSProperties;

  return (
    <div
      style={style}
      className={[
        'magic-marquee',
        vertical ? 'magic-marquee--vertical' : 'magic-marquee--horizontal',
        pauseOnHover ? 'magic-marquee--pause-on-hover' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {Array.from({ length: repeat }).map((_, i) => (
        <div
          key={i}
          aria-hidden={i > 0}
          className={[
            'magic-marquee__track',
            reverse ? 'magic-marquee__track--reverse' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
