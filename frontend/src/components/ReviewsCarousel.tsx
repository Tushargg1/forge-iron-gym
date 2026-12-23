import { Star } from 'lucide-react';
import Marquee from './Marquee';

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

function ReviewCard({ rev }: { rev: ReviewCardItem }) {
  const initials = rev.author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <figure
      className="panel magic-review-card"
      style={{
        margin: 0,
        width: 'min(80vw, 310px)',
        flexShrink: 0,
        padding: 18,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 700,
              fontSize: '0.78rem',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <figcaption style={{ fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {rev.author}
            </figcaption>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {rev.badge}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 2, color: '#f59e0b', flexShrink: 0 }} aria-label={`${rev.rating || 5} out of 5 stars`}>
          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
            <Star key={i} size={12} fill="#f59e0b" />
          ))}
        </div>
      </div>

      <blockquote style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>
        &ldquo;{rev.quote}&rdquo;
      </blockquote>
    </figure>
  );
}

export default function ReviewsCarousel({ reviews }: ReviewsCarouselProps) {
  if (!reviews || reviews.length === 0) return null;

  const mid = Math.ceil(reviews.length / 2);
  const firstRow = reviews.slice(0, mid);
  const secondRow = reviews.slice(mid);

  return (
    <div className="magic-marquee-shell">
      <Marquee pauseOnHover duration="30s" gap="16px" repeat={4}>
        {firstRow.map((rev) => (
          <ReviewCard key={rev.id} rev={rev} />
        ))}
      </Marquee>

      {secondRow.length > 0 && (
        <Marquee reverse pauseOnHover duration="34s" gap="16px" repeat={4}>
          {secondRow.map((rev) => (
            <ReviewCard key={rev.id} rev={rev} />
          ))}
        </Marquee>
      )}
    </div>
  );
}
