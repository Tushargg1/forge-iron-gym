import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Star } from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import BrandLoader from '../components/BrandLoader';

export default function ReviewsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/public/overview')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const reviews = data?.reviews || [];
  const coachFeedback: Array<{ coachName: string; rating: number; comment: string }> = [];
  (data?.settings?.trainers || []).forEach((t: any) => {
    (t.memberRating?.anonymousFeedback || []).forEach((fb: any) => {
      coachFeedback.push({
        coachName: t.name,
        rating: fb.rating,
        comment: fb.comment,
      });
    });
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader gymName={data?.settings?.gymName} openHours={data?.settings?.openHours} />

      <main className="container" style={{ padding: '40px 24px 72px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <span className="badge badge-accent">Verified Athlete Feedback</span>
            <h1 style={{ fontFamily: 'var(--font-slab)', fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 400, textTransform: 'uppercase', marginTop: 8 }}>
              Member Reviews &amp; Coach Ratings
            </h1>
            <div className="accent-rule" />
            <p style={{ color: 'var(--text-secondary)', maxWidth: '62ch' }}>
              Real stories from active Bengaluru members plus anonymous coach ratings submitted inside the Member Portal.
            </p>
          </div>
          <Link to="/portal" className="btn btn-primary btn-sm">
            Rate Your Coach in Portal
          </Link>
        </div>

        {loading ? (
          <BrandLoader label="Loading Member Reviews" sublabel="Gathering verified testimonials and anonymous coach feedback..." />
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
                gap: 18,
              }}
            >
              {reviews.map((rev: any) => (
                <article
                  key={rev.id}
                  className="panel"
                  style={{ padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 3, color: '#f59e0b' }}>
                      {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                        <Star key={i} size={15} fill="#f59e0b" />
                      ))}
                    </div>
                    <p style={{ fontSize: '0.94rem', color: 'var(--text-primary)', lineHeight: 1.58 }}>
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{rev.author}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{rev.badge}</div>
                    </div>
                    <span className="badge badge-ok" style={{ fontSize: '0.7rem' }}>
                      <CheckCircle2 size={11} />
                      Verified
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {coachFeedback.length > 0 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                  Anonymous Active-Member Coach Feedback
                </h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                    gap: 14,
                  }}
                >
                  {coachFeedback.map((fb, idx) => (
                    <div key={idx} className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.9rem' }}>Coach {fb.coachName}</strong>
                        <span className="badge badge-accent mono">{fb.rating}/5 ★</span>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        &ldquo;{fb.comment}&rdquo;
                      </p>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Anonymous Active Member
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
