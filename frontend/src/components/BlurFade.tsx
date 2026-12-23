import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface BlurFadeProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  duration?: number;
  offset?: number;
  blur?: string;
  inView?: boolean;
}

/**
 * Magic UI-style BlurFade reveal component.
 * Animates opacity, blur, and vertical offset smoothly when scrolled into view.
 */
export default function BlurFade({
  children,
  className = '',
  style,
  delay = 0,
  duration = 0.55,
  offset = 14,
  blur = '8px',
  inView = true,
}: BlurFadeProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (!inView) return true;
    return typeof IntersectionObserver === 'undefined';
  });

  useEffect(() => {
    if (!inView || visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, visible]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        filter: visible ? 'blur(0px)' : `blur(${blur})`,
        transform: visible ? 'translateY(0px)' : `translateY(${offset}px)`,
        transitionProperty: 'opacity, filter, transform',
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: visible ? 'auto' : 'opacity, filter, transform',
      }}
    >
      {children}
    </div>
  );
}
