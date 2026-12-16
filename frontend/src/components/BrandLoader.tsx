import { Dumbbell } from 'lucide-react';

interface BrandLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
}

export default function BrandLoader({
  label = 'Loading Forge & Iron',
  sublabel = 'Syncing live club data...',
  fullScreen = false,
}: BrandLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={fullScreen ? 'brand-loader-screen' : 'panel brand-loader-card'}
    >
      <div className="brand-loader-orb" aria-hidden="true">
        <span className="brand-loader-ring" />
        <span className="brand-loader-ring-inner" />
        <span className="brand-loader-core">
          <Dumbbell size={20} />
        </span>
      </div>

      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.05rem',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--text-primary)',
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {sublabel}
        </div>
      </div>

      <div className="brand-loader-track" aria-hidden="true">
        <span className="brand-loader-bar" />
      </div>
    </div>
  );
}
