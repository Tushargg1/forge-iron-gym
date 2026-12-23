import type { CSSProperties } from 'react';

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
 * React Bits-style Drift Wall component.
 * Renders a multi-column vertical photo wall where alternating columns drift smoothly up/down.
 * Pauses on hover; clicking any tile invokes onSelect.
 */
export default function DriftWall({
  images,
  columns = 6,
  speedSeconds = 34,
  onSelect,
}: DriftWallProps) {
  if (!images || images.length === 0) return null;

  // Build N columns by rotating through the available images so every column feels varied
  const colBuckets: DriftWallImage[][] = Array.from({ length: columns }, (_, colIdx) => {
    const bucket: DriftWallImage[] = [];
    const targetPerCol = Math.max(4, images.length);
    for (let i = 0; i < targetPerCol; i++) {
      bucket.push(images[(colIdx * 2 + i) % images.length]);
    }
    return bucket;
  });

  return (
    <div
      className="drift-wall"
      style={{ '--drift-cols': columns } as CSSProperties}
    >
      <div className="drift-wall__grid">
        {colBuckets.map((colImages, colIdx) => {
          const isReverse = colIdx % 2 === 1;
          const duration = speedSeconds + (colIdx % 3) * 7;
          return (
            <div
              key={colIdx}
              className={`drift-wall__col ${isReverse ? 'drift-wall__col--reverse' : ''}`}
              style={{ '--drift-duration': `${duration}s` } as CSSProperties}
            >
              <div className="drift-wall__track">
                {[...colImages, ...colImages].map((img, i) => {
                  const isTall = (colIdx + i) % 3 === 0;
                  return (
                    <button
                      key={`${colIdx}-${img.id}-${i}`}
                      type="button"
                      onClick={() => onSelect?.(img)}
                      aria-label={`Expand ${img.title}`}
                      className="drift-wall__tile"
                      style={{ aspectRatio: isTall ? '3 / 4' : '4 / 3' }}
                    >
                      <img
                        src={img.url}
                        alt={img.title}
                        loading="lazy"
                        className="drift-wall__img"
                      />
                      <span className="drift-wall__label">{img.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
