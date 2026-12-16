import { Star } from 'lucide-react';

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
  if (!reviews || reviews.length === 0) return null;

  const looped = reviews.length > 1 ? [...reviews, ...reviews] : reviews;

  return (
    <div className="reviews-marquee-viewport">
      <div className="reviews-marquee-track">
        {looped.map((rev, idx) => (
          <article
            key={`${rev.id}-${idx}`}
            className="panel"
            style={{
              width: 'min(82vw, 330px)',
              flexShrink: 0,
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
