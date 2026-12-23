import type { CSSProperties } from 'react';
import OfficialDriftWall, { type DriftWallItem } from './official/DriftWall';

export interface DriftWallImage {
  id: string;
  title: string;
  caption?: string;
  url: string;
}

interface DriftWallProps {
  images: DriftWallImage[];
  columns?: number;
  speedSeconds?: number;
  onSelect?: (image: DriftWallImage) => void;
}

/**
 * Wrapper around the official React Bits 3D tilted DriftWall component
 * (https://www.reactbits.dev/c/components/drift-wall?columns=6).
 */
export default function DriftWall({
  images,
  columns = 6,
  speedSeconds = 42,
  onSelect,
}: DriftWallProps) {
  if (!images || images.length === 0) return null;

  const items: DriftWallItem[] = images.map((img) => ({
    image: img.url,
    title: img.title,
  }));

  const containerStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: 'clamp(480px, 72vh, 720px)',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    border: '1px solid var(--border-subtle)',
    backgroundColor: '#0b0b12',
  };

  return (
    <div style={containerStyle}>
      <OfficialDriftWall
        items={items}
        columns={columns}
        tileWidth={210}
        tileHeight={145}
        gap={16}
        radius={14}
        tilt={16}
        turn={-14}
        speed={speedSeconds}
        pauseOnHover
        lift={70}
        dim={0.72}
        overlayColor="#09090b"
      />
      {onSelect && (
        <div
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            zIndex: 5,
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
          }}
        >
          {images.slice(0, 5).map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => onSelect(img)}
              className="btn btn-secondary btn-sm"
              style={{
                backgroundColor: 'rgba(15, 15, 20, 0.72)',
                borderColor: 'rgba(255, 255, 255, 0.18)',
                color: '#ffffff',
                fontSize: '0.7rem',
                padding: '0 9px',
                minHeight: 28,
              }}
            >
              {img.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
