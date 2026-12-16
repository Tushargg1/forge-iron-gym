import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';

export interface ReviewCardItem {
  id: string;
  author: string;
  badge: string;
  rating: number;
  quote: string;
}

interface ReviewsCarouselProps {
  reviews: ReviewCardItem[];
}

export default function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (reviews.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % reviews.length;
        const el = trackRef.current;
        if (el) {
          const child = el.children[next] as HTMLElement | undefined;
          if (child) {
            el.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
          }
        }
        return next;
      });
    }, 3800);
    return () => clearInterval(timer);
  }, [reviews.length, paused]);

  if (!reviews || reviews.length === 0) return null;

  function scrollToIndex(idx: number) {
    const wrapped = (idx + reviews.length) % reviews.length;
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
      style={{ position: 'relative' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {reviews.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous review"
            style={{
              position: 'absolute',
              left: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 4,
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: 'rgba(15, 17, 21, 0.68)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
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
            aria-label="Next review"
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 4,
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: 'rgba(15, 17, 21, 0.68)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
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
          paddingBottom: 4,
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="panel"
            style={{
              flex: '0 0 min(84vw, 340px)',
              scrollSnapAlign: 'start',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 3, color: '#f59e0b' }}>
                {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                  <Star key={i} size={14} fill="#f59e0b" />
                ))}
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                &ldquo;{rev.quote}&rdquo;
              </p>
            </div>
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{rev.author}</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{rev.badge}</div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
