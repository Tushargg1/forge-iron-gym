import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface GalleryImageItem {
  id: string;
  title: string;
  caption?: string;
  url: string;
}

interface GymGalleryCarouselProps {
  images: GalleryImageItem[];
  compact?: boolean;
}

export default function GymGalleryCarousel({
  images,
  compact = false,
}: GymGalleryCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const items = images && images.length > 0 ? images : [];

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        const el = trackRef.current;
        if (el) {
          const child = el.children[next] as HTMLElement | undefined;
          if (child) {
            el.scrollTo({
              left: child.offsetLeft,
              behavior: 'smooth',
            });
          }
        }
        return next;
      });
    }, 3400);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  if (items.length === 0) return null;

  function scrollToIndex(idx: number) {
    const wrapped = (idx + items.length) % items.length;
    setActiveIndex(wrapped);
    const el = trackRef.current;
    if (el) {
      const child = el.children[wrapped] as HTMLElement | undefined;
      if (child) {
        el.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
      }
    }
  }

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <h2
            style={{
              fontFamily: compact ? 'var(--font-display)' : 'var(--font-slab)',
              fontSize: compact ? '1.2rem' : 'clamp(1.5rem, 2.8vw, 2rem)',
              fontWeight: compact ? 700 : 400,
              textTransform: compact ? 'none' : 'uppercase',
            }}
          >
            Club Facilities &amp; Training Zones
          </h2>
          {!compact && <div className="accent-rule" />}
        </div>

        {items.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              className="btn btn-secondary btn-sm"
              aria-label="Previous gym photo"
              style={{ padding: '0 10px' }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              className="btn btn-secondary btn-sm"
              aria-label="Next gym photo"
              style={{ padding: '0 10px' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        className="gallery-scroll-track"
        style={{
          display: 'flex',
          gap: 16,
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollBehavior: 'smooth',
          paddingBottom: 6,
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {items.map((img) => (
          <div
            key={img.id}
            className="panel panel-interactive gallery-scroll-card"
            style={{
              flex: compact ? '0 0 min(82vw, 340px)' : '0 0 min(85vw, 390px)',
              scrollSnapAlign: 'start',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <img
              src={img.url}
              alt={img.title}
              loading="lazy"
              style={{
                width: '100%',
                height: compact ? 185 : 225,
                objectFit: 'cover',
                display: 'block',
              }}
            />
            <div style={{ padding: compact ? 16 : 18 }}>
              <h3 style={{ fontSize: compact ? '1.02rem' : '1.12rem', fontWeight: 700 }}>
                {img.title}
              </h3>
              {img.caption && (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {img.caption}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
          {items.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => scrollToIndex(i)}
              aria-label={`View ${img.title}`}
              style={{
                width: i === activeIndex ? 22 : 8,
                height: 8,
                borderRadius: 999,
                border: 'none',
                padding: 0,
                backgroundColor: i === activeIndex ? 'var(--accent)' : 'var(--border-strong)',
                transition: 'width 200ms var(--ease-out), background-color 200ms var(--ease-out)',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
