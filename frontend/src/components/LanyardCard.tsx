import type { CSSProperties, ReactNode } from 'react';
import Lanyard from './official/Lanyard';

interface LanyardCardProps {
  children: ReactNode;
  frontImage?: string;
  backImage?: string;
  label?: string;
  style?: CSSProperties;
  className?: string;
}

/**
 * Official React Bits 3D Three.js Lanyard badge:
 * - Front side: full trainer photo
 * - Back side: crisp ID card details (name, role, shift, credentials, score, bio)
 * Grab, drag, or spin the 3D badge to flip between photo and details.
 */
export default function LanyardCard({
  children,
  frontImage,
  backImage,
  style,
  className = '',
}: LanyardCardProps) {
  return (
    <article
      className={`panel ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        padding: 0,
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 500,
          background:
            'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(234, 0, 41, 0.12), rgba(14, 14, 18, 0.06) 75%)',
          borderBottom: '1px solid var(--border-subtle)',
          overflow: 'hidden',
        }}
      >
        <Lanyard
          frontImage={frontImage}
          backImage={backImage}
          cardColor="#141418"
          strapColor="#ea0029"
          metal="silver"
          finish="glossy"
          orientation="portrait"
          size={0.96}
          strapLength={0.32}
          gravity={1.1}
          breeze={0.35}
          interactive
        />
        <span
          className="mono"
          style={{
            position: 'absolute',
            bottom: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '3px 10px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 17, 21, 0.65)',
            color: '#f4f4f5',
            fontSize: '0.64rem',
            letterSpacing: '0.06em',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          Drag / spin badge to flip ↻
        </span>
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </article>
  );
}
