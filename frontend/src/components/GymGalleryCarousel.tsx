import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import BlurFade from './BlurFade';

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
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const items = images && images.length > 0 ? images : [];

  useEffect(() => {
    if (expandedIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setExpandedIndex(null);
      if (e.key === 'ArrowLeft') {
        setExpandedIndex((prev) => (prev === null ? null : (prev - 1 + items.length) % items.length));
      }
      if (e.key === 'ArrowRight') {
        setExpandedIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedIndex, items.length]);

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

      <div style={{ position: 'relative' }}>
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              aria-label="Previous gym photo"
              style={{
                position: 'absolute',
                left: 10,
                top: compact ? 92 : 112,
                transform: 'translateY(-50%)',
                zIndex: 4,
                width: 38,
                height: 38,
                borderRadius: '50%',
                backgroundColor: 'rgba(15, 17, 21, 0.68)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
                display: 'grid',
                placeItems: 'center',
                padding: 0,
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              aria-label="Next gym photo"
              style={{
                position: 'absolute',
                right: 10,
                top: compact ? 92 : 112,
                transform: 'translateY(-50%)',
                zIndex: 4,
                width: 38,
                height: 38,
                borderRadius: '50%',
                backgroundColor: 'rgba(15, 17, 21, 0.68)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
                display: 'grid',
                placeItems: 'center',
                padding: 0,
              }}
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}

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
          {items.map((img, i) => (
            <BlurFade
              key={img.id}
              delay={0.04 + Math.min(i, 4) * 0.06}
              offset={12}
              style={{
                flex: compact ? '0 0 min(82vw, 340px)' : '0 0 min(85vw, 390px)',
                scrollSnapAlign: 'start',
                display: 'flex',
              }}
            >
              <div
                className="panel panel-interactive gallery-scroll-card"
                onClick={() => setExpandedIndex(i)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedIndex(i);
                  }
                }}
                aria-label={`Expand ${img.title}`}
                style={{
                  width: '100%',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'zoom-in',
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
            </BlurFade>
          ))}
        </div>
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

      {expandedIndex !== null && items[expandedIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={items[expandedIndex].title}
          onClick={() => setExpandedIndex(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            backgroundColor: 'rgba(10, 12, 16, 0.9)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <button
            type="button"
            aria-label="Close expanded photo"
            onClick={() => setExpandedIndex(null)}
            style={{
              position: 'fixed',
              top: 16,
              right: 16,
              zIndex: 96,
              width: 38,
              height: 38,
              borderRadius: '50%',
              backgroundColor: 'rgba(15, 17, 21, 0.78)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
            }}
          >
            <X size={18} />
          </button>

          <img
            src={items[expandedIndex].url}
            alt={items[expandedIndex].title}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '94vw',
              maxHeight: '88vh',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
              display: 'block',
            }}
          />
        </div>
      )}
    </div>
  );
}
