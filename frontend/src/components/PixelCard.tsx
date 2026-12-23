import type { CSSProperties, ReactNode } from 'react';
import OfficialPixelCard from './official/PixelCard';

interface PixelCardProps {
  variant?: 'default' | 'crimson';
  active?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Wrapper around the official React Bits PixelCard component
 * (https://www.reactbits.dev/c/components/pixel-card).
 */
export default function PixelCard({
  variant = 'default',
  active = false,
  className = '',
  style,
  children,
}: PixelCardProps) {
  const isCrimson = variant === 'crimson';

  return (
    <OfficialPixelCard
      variant={isCrimson ? 'pink' : 'default'}
      trigger={active ? 'always' : 'hover'}
      colors={
        isCrimson
          ? ['#fecdd3', '#ff6b85', '#ea0029']
          : ['#f8fafc', '#cbd5e1', '#64748b']
      }
      glowColor={isCrimson ? '#ea0029' : '#94a3b8'}
      gap={6}
      speed={isCrimson ? 40 : 30}
      theme="dark"
      radius={16}
      className={className}
      style={{
        width: '100%',
        height: 'auto',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'space-between',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 22,
          height: '100%',
          flex: 1,
          width: '100%',
        }}
      >
        {children}
      </div>
    </OfficialPixelCard>
  );
}
