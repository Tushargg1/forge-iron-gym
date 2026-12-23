import type { CSSProperties, ReactNode } from 'react';
import Lanyard from './official/Lanyard';

interface LanyardCardProps {
  children: ReactNode;
  frontImage?: string;
  label?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * Wraps the official React Bits 3D Three.js Lanyard component above the coach details card.
 * Users can grab, swing, and spin the real 3D WebGL badge suspended from a physics strap.
 */
export default function LanyardCard({
  children,
  frontImage,
  style,
  className = '',
}: LanyardCardProps) {
  return (
    <article
      className={`panel ${className}`}
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {/* Official React Bits 3D WebGL Lanyard Badge */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 280,
          background:
            'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(234, 0, 41, 0.12), var(--bg-surface) 75%)',
          borderBottom: '1px solid var(--border-subtle)',
          overflow: 'hidden',
        }}
      >
        <Lanyard
          frontImage={frontImage}
          cardColor="#141418"
          strapColor="#ea0029"
          metal="silver"
          finish="holographic"
          orientation="portrait"
          size={0.92}
          strapLength={0.42}
          gravity={1.1}
          breeze={0.35}
          interactive
        />
      </div>

      {/* Coach Info, Score, Badges & Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {children}
      </div>
    </article>
  );
}

