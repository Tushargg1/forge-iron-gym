import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Flame,
  Clock,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Users,
  Search,
  Star,
  X,
} from 'lucide-react';
import { apiFetch, getStoredUser } from '../api';
import PublicHeader from '../components/PublicHeader';
import TrainerShowcase from '../components/TrainerShowcase';
import GymGalleryCarousel from '../components/GymGalleryCarousel';
import ReviewsCarousel from '../components/ReviewsCarousel';
import FlickeringGrid from '../components/FlickeringGrid';
import PixelCard from '../components/PixelCard';
import AthleteBadgesModal, { type AthleteBadgesModalSubject } from '../components/AthleteBadgesModal';

interface PublicOverview {
  settings: {
    gymName: string;
    subtitle: string;
    openHours: string;
    address: string;
    contactEmail: string;
    contactPhone: string;
    whatsappNumber?: string;
    googleMapsUrl?: string;
    instagramUrl?: string;
    youtubeUrl?: string;
    facebookUrl?: string;
    xUrl?: string;
    announcement: string;
    plans: Array<{
      name: string;
      price: number;
      durationDays: number;
      perks: string[];
    }>;
  };
  classes: Array<{
    id: string;
    title: string;
    category: string;
    trainer: string;
    dayOfWeek: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    capacity: number;
    enrolledCount: number;
    description: string;
  }>;
  leaderboardPreview: Array<{
    id: string;
    name: string;
    avatarColor: string;
    goal: string;
    currentStreak: number;
    longestStreak: number;
    totalCheckIns: number;
    badges?: Array<{ id: string; label: string; icon?: string }>;
  }>;
  reviews?: Array<{
    id: string;
    author: string;
    badge: string;
    rating: number;
    quote: string;
  }>;
  stats: {
    activeMembers: number;
    weeklyClasses: number;
  };
}

export default function LandingPage() {
  const [data, setData] = useState<PublicOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Class' | 'Event' | 'Workshop'>('All');
  const [classSearch, setClassSearch] = useState('');
  const [error, setError] = useState('');
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const plansRef = useRef<HTMLDivElement | null>(null);
  const [planScroll, setPlanScroll] = useState({ left: false, right: true });
  const [activePlanIdx, setActivePlanIdx] = useState(0);
  const [isMobilePlans, setIsMobilePlans] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [selectedAthleteBadges, setSelectedAthleteBadges] = useState<AthleteBadgesModalSubject | null>(null);
  const location = useLocation();
  const user = getStoredUser();

  useEffect(() => {
    if (loading) return;
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const id = location.hash.replace('#', '');
    const t = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => clearTimeout(t);
  }, [location.hash, loading]);

  function updatePlanScroll() {
    const el = plansRef.current;
    const mobile = window.innerWidth < 1024;
    setIsMobilePlans(mobile);
    if (!el) return;
    setPlanScroll({
      left: el.scrollLeft > 8,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8,
    });
    if (mobile && el.children.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      Array.from(el.children).forEach((child, idx) => {
        const htmlChild = child as HTMLElement;
        const dist = Math.abs(htmlChild.offsetLeft - el.scrollLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      setActivePlanIdx(bestIdx);
    }
  }

  useEffect(() => {
    updatePlanScroll();
    window.addEventListener('resize', updatePlanScroll);
    return () => window.removeEventListener('resize', updatePlanScroll);
  }, [loading, data?.settings?.plans?.length]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');
    setReviewSubmitting(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/public/reviews', {
        method: 'POST',
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setReviewSuccess(res.message || 'Thank you! Your review has been sent privately to the club admin.');
      setReviewComment('');
      setReviewRating(5);
    } catch (err: any) {
      setReviewError(
        err?.message ||
          'You must have an active membership for reviewing. Only active members can send reviews.'
      );
    } finally {
      setReviewSubmitting(false);
    }
  }

  useEffect(() => {
    apiFetch<PublicOverview>('/public/overview')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredClasses =
    data?.classes.filter((c) => {
      if (filter !== 'All' && c.category !== filter) return false;
      if (classSearch.trim()) {
        const q = classSearch.trim().toLowerCase();
        const hay = `${c.title} ${c.description} ${c.trainer} ${c.dayOfWeek} ${c.location}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    }) || [];

  return (
    <div>
      <PublicHeader gymName={data?.settings.gymName} openHours={data?.settings.openHours} />

      {/* Live Announcement Bar */}
      {data?.settings.announcement && (
        <div
          className="announcement-bar"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '9px 0',
          }}
        >
          <div
            className="container"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              fontSize: '0.875rem',
            }}
          >
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
              {data.settings.announcement}
            </span>
            <a
              href="#schedule"
              style={{ color: 'var(--accent)', fontWeight: 600, whiteSpace: 'nowrap' }}
            >
              View Events
            </a>
          </div>
        </div>
      )}

      {/* Full-Bleed Washed Editorial Hero Section */}
      <section className="hero-editorial" style={{ position: 'relative', overflow: 'hidden', padding: '72px 0 68px', borderBottom: '1px solid var(--border-subtle)' }}>
        <FlickeringGrid
          squareSize={4}
          gridGap={7}
          color="#ea0029"
          maxOpacity={0.14}
          flickerChance={0.28}
          style={{
            zIndex: 0,
            maskImage: 'radial-gradient(ellipse 85% 80% at 50% 45%, #000 35%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 85% 80% at 50% 45%, #000 35%, transparent 100%)',
          }}
        />
        <div
          className="container"
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))',
            gap: 44,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span
              className="mono"
              style={{
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--accent)',
              }}
            >
              Est. 2024 · Strength &amp; Athletic Club
            </span>
            <h1
              style={{
                fontFamily: 'var(--font-slab)',
                fontSize: 'clamp(2.4rem, 5vw, 3.85rem)',
                fontWeight: 400,
                lineHeight: 1.04,
                letterSpacing: '0.01em',
                textTransform: 'uppercase',
                color: 'var(--text-primary)',
              }}
            >
              Forged Against{' '}
              <span style={{ color: 'var(--accent)' }}>Excuses.</span>
            </h1>
            <div className="accent-rule" />
            <p
              style={{
                fontSize: '1.05rem',
                color: 'var(--text-secondary)',
                maxWidth: '46ch',
                lineHeight: 1.65,
              }}
            >
              Scan the reception QR every session, follow body-tailored workout splits with live
              calorie burn, chat privately with certified coaches, and manage dues in one athletic club portal.
            </p>
            <div className="hero-cta-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 8 }}>
              <Link
                to={
                  user
                    ? user.role === 'admin'
                      ? '/admin'
                      : user.role === 'trainer' || user.role === 'worker'
                      ? '/staff'
                      : '/portal'
                    : '/login'
                }
                className="btn btn-primary"
              >
                {user ? 'Open Dashboard' : 'Member & Staff Login'}
                <ArrowRight size={17} />
              </Link>
              <a href="#schedule" className="btn btn-secondary">
                Explore Classes &amp; Timings
              </a>
            </div>
          </div>

          {/* High-Contrast Charcoal Live Club Pulse Card */}
          <div
            className="band-charcoal hero-pulse-card"
            style={{
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-elevated)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', letterSpacing: '0.04em', textTransform: 'uppercase', color: '#ffffff' }}>
                  Live Streak Leaders
                </h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted-on-obsidian)', marginTop: 2 }}>
                  Consecutive daily gym check-ins
                </p>
              </div>
              <span className="badge badge-accent tabular">
                <Flame size={14} />
                {loading ? 'Loading...' : `${data?.stats.activeMembers ?? 0} Active`}
              </span>
            </div>

            {error && (
              <p style={{ color: 'var(--status-danger)', fontSize: '0.875rem' }}>{error}</p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {loading && (
                <>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted-on-obsidian)' }}>
                    Loading live streak leaders...
                  </p>
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="skeleton"
                      style={{
                        height: 54,
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                      }}
                    />
                  ))}
                </>
              )}
              {!loading &&
                (data?.leaderboardPreview || []).slice(0, 4).map((member, idx) => (
                <div
                  key={member.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 auto' }}>
                    <span
                      className={`rank-chip ${idx === 0 ? 'is-top' : ''}`}
                      style={{
                        backgroundColor: idx === 0 ? 'rgba(234, 0, 41, 0.28)' : 'rgba(255,255,255,0.1)',
                        color: idx === 0 ? '#ff6b85' : '#f5f2eb',
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        flexShrink: 0,
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: member.avatarColor,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        color: '#fff',
                      }}
                    >
                      {member.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <button
                        type="button"
                        onClick={() => setSelectedAthleteBadges(member)}
                        style={{
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          color: 'var(--text-on-obsidian)',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textAlign: 'left',
                          textDecoration: 'underline',
                          textDecorationColor: 'rgba(255, 255, 255, 0.35)',
                          textUnderlineOffset: 3,
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          display: 'block',
                        }}
                      >
                        {member.name}
                      </button>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted-on-obsidian)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {member.goal}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 8 }}>
                    <div
                      className="mono tabular"
                      style={{ fontWeight: 700, color: '#ff6b85', fontSize: '0.95rem' }}
                    >
                      {member.currentStreak}d streak
                    </div>
                    <div
                      className="mono tabular"
                      style={{ fontSize: '0.75rem', color: 'var(--text-muted-on-obsidian)' }}
                    >
                      {member.totalCheckIns} sessions
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 10,
                borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                fontSize: '0.85rem',
                color: 'var(--text-muted-on-obsidian)',
              }}
            >
              <span>Scan reception QR on arrival</span>
              <Link to="/login" style={{ color: '#ff6b85', fontWeight: 600 }}>
                Log Today&apos;s Session
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About Gym Preview Strip + Load More */}
      <section id="about" style={{ padding: '44px 0', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
        <div
          className="container"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <span className="mono" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                About Forge &amp; Iron
              </span>
              <h2 style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 700, marginTop: 4 }}>
                Strength Foundry &amp; Athletic Club in Indiranagar
              </h2>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', maxWidth: '64ch', marginTop: 4 }}>
                Calibrated powerlifting platforms, Olympic barbell velocity coaching, Indian nutrition tracking, and QR-verified consistency.
              </p>
            </div>
            <Link to="/about" className="btn btn-secondary btn-sm" style={{ borderRadius: 999, padding: '0 16px' }}>
              Read Our Story
              <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
              gap: 24,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>01</span>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>QR Attendance &amp; Streaks</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Scan the front-desk QR code to log daily Entry &amp; Exit, protect your streak, and climb the club leaderboard.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>02</span>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Smart Workout &amp; Diet Engine</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                PPL, Upper/Lower, or Custom body-part splits paired with Indian meal protein &amp; hydration targets.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>03</span>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>Private Coach Chat &amp; GST Billing</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Book 1-on-1 PT slots, chat with coaches without sharing phone numbers, and download GST receipts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Club Facilities Scrolling Carousel */}
      <section id="gallery" style={{ padding: '56px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <GymGalleryCarousel
            images={
              (data?.settings as any)?.galleryImages || [
                {
                  id: 'def_1',
                  title: 'Main Lifting Platform',
                  caption: 'Calibrated plates, Olympic squat racks, and dedicated deadlift platforms.',
                  url: '/images/gym-floor.jpg',
                },
                {
                  id: 'def_2',
                  title: 'Turf & Conditioning Zone',
                  caption: 'Concept2 rowers, heavy sleds, kettlebells, and coach-led metabolic sessions.',
                  url: '/images/training-zone.jpg',
                },
                {
                  id: 'def_3',
                  title: 'Combat & Boxing Studio',
                  caption: 'Heavy leather bags, footwork turf lanes, and rotational core conditioning.',
                  url: '/images/combat-studio.jpg',
                },
                {
                  id: 'def_4',
                  title: 'Free Weights & Dumbbell Wall',
                  caption: 'Full knurled urethane dumbbell run from 2.5 kg to 60 kg with competition benches.',
                  url: '/images/dumbbell-zone.jpg',
                },
                {
                  id: 'def_5',
                  title: 'Mobility & Recovery Loft',
                  caption: 'Sunlit stretching loft with stall bars, mobility bands, and breathwork zones.',
                  url: '/images/recovery-lounge.jpg',
                },
              ]
            }
          />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Link to="/gallery" className="btn btn-secondary btn-sm" style={{ borderRadius: 999, padding: '0 18px' }}>
              View All Gym Photos
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Coaching Team & Trainers Preview — Charcoal Contrast Band */}
      {((data?.settings as any)?.trainers?.length ?? 0) > 0 && (
        <section id="trainers" className="band-charcoal" style={{ padding: '64px 0' }}>
          <div className="container">
            <div style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontFamily: 'var(--font-slab)',
                  fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)',
                  fontWeight: 400,
                  textTransform: 'uppercase',
                  color: '#ffffff',
                }}
              >
                Certified Coaches &amp; Trainers
              </h2>
              <div className="accent-rule" />
              <p style={{ color: 'var(--text-muted-on-obsidian)', marginTop: 6 }}>
                Train under specialized strength, Olympic lifting, metabolic conditioning, and recovery coaches.
              </p>
            </div>
            <TrainerShowcase
              trainers={(data?.settings as any)?.trainers || []}
              horizontal
              endAction={
                <div
                  style={{
                    flex: '0 0 auto',
                    scrollSnapAlign: 'start',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 6px',
                  }}
                >
                  <Link
                    to="/team"
                    className="btn btn-primary"
                    style={{
                      borderRadius: 999,
                      padding: '0 22px',
                      whiteSpace: 'nowrap',
                      minHeight: 48,
                    }}
                  >
                    Meet Our Full Team
                    <ArrowRight size={16} />
                  </Link>
                </div>
              }
            />
          </div>
        </section>
      )}

      {/* People Reviews Preview Section */}
      {(data?.reviews?.length ?? 0) > 0 && (
        <section id="reviews" style={{ padding: '60px 0', borderTop: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
          <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.15rem)', fontWeight: 700 }}>
                  What Our Members Say
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                  Verified reviews from active athletes training at FORGE &amp; IRON.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewError('');
                  setReviewSuccess('');
                  setReviewModalOpen(true);
                }}
                className="btn btn-secondary btn-sm"
                style={{ borderRadius: 999, padding: '0 16px' }}
              >
                Give Us a Review
                <ArrowRight size={14} />
              </button>
            </div>

            <ReviewsCarousel reviews={data?.reviews || []} />
          </div>
        </section>
      )}

      {/* Classes & Events Section */}
      <section id="schedule" style={{ padding: '64px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 28,
            }}
          >
            <div>
              <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 700 }}>
                Classes, Events &amp; Timings
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
                Reserve your spot inside the Member Portal. Capacity updates in real time.
              </p>
            </div>
            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                alignItems: 'center',
                width: '100%',
                maxWidth: 620,
              }}
            >
              <div style={{ position: 'relative', minWidth: 220, flex: '1 1 240px' }}>
                <Search size={15} style={{ position: 'absolute', left: 11, top: 13, color: 'var(--text-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34 }}
                  value={classSearch}
                  onChange={(e) => setClassSearch(e.target.value)}
                  placeholder="Search class, coach, or day..."
                  aria-label="Search classes and events"
                />
              </div>
              <div
                className="pill-group"
                style={{
                  flex: '1 1 260px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                }}
              >
                {(['All', 'Class', 'Event', 'Workshop'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ width: '100%', padding: '0 4px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
              gap: 18,
            }}
          >
            {loading &&
              [1, 2, 3].map((n) => (
                <div key={n} className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="skeleton" style={{ height: 20, width: '35%' }} />
                  <div className="skeleton" style={{ height: 24, width: '75%' }} />
                  <div className="skeleton" style={{ height: 42, width: '100%' }} />
                </div>
              ))}
            {!loading &&
              filteredClasses.slice(0, 5).map((cls) => (
              <div
                key={cls.id}
                className="panel panel-interactive"
                style={{
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                  borderLeft: cls.category !== 'Class' ? '3px solid var(--accent)' : undefined,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      className={`badge ${
                        cls.category === 'Event'
                          ? 'badge-accent'
                          : cls.category === 'Workshop'
                          ? 'badge-warn'
                          : 'badge-neutral'
                      }`}
                    >
                      {cls.category}
                    </span>
                    <span className="mono tabular" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {cls.dayOfWeek} {cls.date ? `· ${cls.date}` : ''}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>{cls.title}</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {cls.description}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    paddingTop: 14,
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} color="var(--accent)" />
                      <span className="mono tabular">
                        {cls.startTime} – {cls.endTime}
                      </span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} color="var(--accent)" />
                      <span className="mono tabular">
                        {cls.enrolledCount}/{cls.capacity} booked
                      </span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Coach: {cls.trainer}</span>
                    <span>{cls.location}</span>
                  </div>
                  <div className="capacity-track" aria-hidden="true">
                    <div
                      className="capacity-fill"
                      style={{
                        width: `${Math.min(100, Math.round((cls.enrolledCount / Math.max(1, cls.capacity)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!loading && (data?.classes.length ?? 0) > 0 && (
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
              <Link
                to="/classes"
                className="btn btn-primary"
                style={{ borderRadius: 999, padding: '0 24px', whiteSpace: 'nowrap' }}
              >
                View All {data?.classes.length} Classes &amp; Events
                <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Leaderboard Section */}
      <section id="leaderboard" style={{ padding: '64px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 700 }}>
              Consistency Leaderboard
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Ranked by active daily check-in streaks across all club members.
            </p>
          </div>

          <div className="panel table-wrap">
            <table className="data-table leaderboard-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Athlete</th>
                  <th>Training Focus</th>
                  <th>Current Streak</th>
                  <th>Longest Streak</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>
                      Loading consistency leaderboard...
                    </td>
                  </tr>
                ) : (
                  (data?.leaderboardPreview || []).map((m, idx) => (
                  <tr key={m.id}>
                    <td className="mono tabular" style={{ fontWeight: 700, color: idx === 0 ? 'var(--accent)' : 'var(--text-secondary)' }}>
                      #{idx + 1}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      <button
                        type="button"
                        onClick={() => setSelectedAthleteBadges(m)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          font: 'inherit',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          textAlign: 'left',
                          textDecoration: 'underline',
                          textDecorationColor: 'var(--border-strong)',
                          textUnderlineOffset: 3,
                        }}
                      >
                        {m.name}
                      </button>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.goal}</td>
                    <td>
                      <span className="badge badge-accent mono tabular">
                        <Flame size={13} />
                        {m.currentStreak} days
                      </span>
                    </td>
                    <td className="mono tabular">{m.longestStreak} days</td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Membership Plans — Obsidian Dark Contrast Band */}
      <section id="memberships" className="obsidian-band" style={{ padding: '72px 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 32 }}>
            <div>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 700, color: 'var(--text-on-obsidian)' }}>
                Membership Tiers
              </h2>
              <p style={{ color: 'var(--text-muted-on-obsidian)', marginTop: 6 }}>
                Automated fee due reminders, transparent INR renewals, and full member portal access.
              </p>
            </div>
            {(planScroll.left || planScroll.right) && (
              <div className="plans-nav-arrows">
                <button
                  type="button"
                  aria-label="Scroll membership plans left"
                  disabled={!planScroll.left}
                  onClick={() => plansRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 0,
                    backgroundColor: planScroll.left ? 'var(--accent)' : 'rgba(255, 255, 255, 0.06)',
                    border: `1px solid ${planScroll.left ? 'var(--accent)' : 'rgba(255, 255, 255, 0.14)'}`,
                    color: planScroll.left ? '#ffffff' : 'rgba(255, 255, 255, 0.3)',
                    boxShadow: planScroll.left ? '0 4px 14px rgba(234, 0, 41, 0.38)' : 'none',
                    opacity: planScroll.left ? 1 : 0.55,
                    transition: 'all 180ms ease',
                  }}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Scroll membership plans right"
                  disabled={!planScroll.right}
                  onClick={() => plansRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 0,
                    backgroundColor: planScroll.right ? 'var(--accent)' : 'rgba(255, 255, 255, 0.06)',
                    border: `1px solid ${planScroll.right ? 'var(--accent)' : 'rgba(255, 255, 255, 0.14)'}`,
                    color: planScroll.right ? '#ffffff' : 'rgba(255, 255, 255, 0.3)',
                    boxShadow: planScroll.right ? '0 4px 14px rgba(234, 0, 41, 0.38)' : 'none',
                    opacity: planScroll.right ? 1 : 0.55,
                    transition: 'all 180ms ease',
                  }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>

          <div ref={plansRef} onScroll={updatePlanScroll} className="plans-row">
            {loading &&
              [1, 2, 3, 4].map((n) => (
                <div key={n} className="obsidian-card plans-row-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="skeleton" style={{ height: 22, width: '60%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                  <div className="skeleton" style={{ height: 34, width: '45%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                  <div className="skeleton" style={{ height: 70, width: '100%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                </div>
              ))}
            {!loading &&
              (data?.settings.plans || []).map((plan, i) => {
              const isHighlighted = isMobilePlans ? i === activePlanIdx : i === 1;
              return (
              <PixelCard
                key={plan.name}
                variant={isHighlighted ? 'crimson' : 'default'}
                active={isHighlighted}
                className="obsidian-card panel-interactive plans-row-card"
                style={{
                  padding: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: isHighlighted ? 'var(--accent)' : 'rgba(245, 242, 235, 0.12)',
                  boxShadow: isHighlighted
                    ? '0 0 0 1px var(--accent), 0 0 28px rgba(234, 0, 41, 0.25), var(--shadow-elevated)'
                    : undefined,
                  opacity: isMobilePlans && !isHighlighted ? 0.72 : 1,
                  transition: 'border-color 220ms ease, box-shadow 220ms ease, opacity 220ms ease',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-on-obsidian)' }}>{plan.name}</h3>
                    {i === 1 && <span className="badge badge-accent">Popular</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="mono tabular" style={{ fontSize: '2.1rem', fontWeight: 700, color: 'var(--text-on-obsidian)' }}>
                      ₹{plan.price.toLocaleString('en-IN')}
                    </span>
                    <span style={{ color: 'var(--text-muted-on-obsidian)', fontSize: '0.875rem' }}>
                      / {plan.durationDays} days
                    </span>
                  </div>
                  <ul
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      margin: '8px 0 0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    {plan.perks.map((perk) => (
                      <li
                        key={perk}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '0.875rem',
                          color: 'var(--text-muted-on-obsidian)',
                        }}
                      >
                        <Check size={15} color="#34d399" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/login?mode=register&plan=${encodeURIComponent(plan.name)}`}
                  className={`btn ${i === 1 ? 'btn-primary' : 'btn-secondary'}`}
                  style={{
                    width: '100%',
                    ...(i !== 1
                      ? {
                          backgroundColor: 'rgba(255,255,255,0.07)',
                          borderColor: 'rgba(255,255,255,0.18)',
                          color: 'var(--text-on-obsidian)',
                        }
                      : {}),
                  }}
                >
                  Start {plan.name}
                </Link>
              </PixelCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Asymmetric Split Editorial Footer */}
      <footer>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
          }}
        >
          {/* Left Dark Photo CTA */}
          <div
            className="footer-split-pane"
            style={{
              backgroundImage:
                'linear-gradient(120deg, rgba(17,17,20,0.88), rgba(17,17,20,0.78)), url(/images/training-zone.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              color: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 14,
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-slab)',
                fontSize: 'clamp(1.7rem, 3vw, 2.3rem)',
                fontWeight: 400,
                textTransform: 'uppercase',
                color: '#ffffff',
              }}
            >
              Ready to Train With Discipline?
            </h2>
            <div className="accent-rule" />
            <p style={{ color: 'rgba(247,245,242,0.82)', maxWidth: '42ch', fontSize: '0.95rem' }}>
              Step onto the Indiranagar floor, scan your daily QR, and train under India&apos;s strongest coaching roster.
            </p>
            <div style={{ paddingTop: 6 }}>
              <Link to="/login?mode=register" className="btn btn-primary">
                Claim Your Membership
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* Right Paper Info & Links */}
          <div
            className="footer-split-pane"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 24,
            }}
          >
            <div className="footer-links-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Club &amp; Training
                </span>
                <a href="#trainers" style={{ fontSize: '0.88rem' }}>Coaches &amp; Scores</a>
                <a href="#schedule" style={{ fontSize: '0.88rem' }}>Classes &amp; Timings</a>
                <a href="#leaderboard" style={{ fontSize: '0.88rem' }}>Streak Leaderboard</a>
                <a href="#memberships" style={{ fontSize: '0.88rem' }}>Membership Plans</a>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Legal &amp; Safety
                </span>
                <Link to="/legal#terms" style={{ fontSize: '0.88rem' }}>Terms &amp; Conditions</Link>
                <Link to="/legal#privacy" style={{ fontSize: '0.88rem' }}>DPDP Privacy Policy</Link>
                <Link to="/legal#waiver" style={{ fontSize: '0.88rem' }}>Liability Waiver</Link>
                <Link to="/legal#refunds" style={{ fontSize: '0.88rem' }}>Refund Policy</Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Portals
                </span>
                <Link to="/login" style={{ fontSize: '0.88rem' }}>Member Portal</Link>
                <Link to="/login" style={{ fontSize: '0.88rem' }}>Trainer &amp; Staff Desk</Link>
                <Link to="/login" style={{ fontSize: '0.88rem' }}>Admin Center</Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, minWidth: 0 }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Contact &amp; Location
                </span>
                {(data?.settings.contactPhone || '+91 80 4120 8800') && (
                  <a
                    href={`tel:${(data?.settings.contactPhone || '+91 80 4120 8800').replace(/\s+/g, '')}`}
                    style={{ fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: 6, width: 'fit-content', whiteSpace: 'nowrap' }}
                  >
                    <Phone size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
                    <span>{data?.settings.contactPhone || '+91 80 4120 8800'}</span>
                  </a>
                )}
                {(data?.settings.contactEmail || 'desk@forgeiron.gym') && (
                  <a
                    href={`mailto:${data?.settings.contactEmail || 'desk@forgeiron.gym'}`}
                    style={{ fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: 6, width: 'fit-content', maxWidth: '100%', wordBreak: 'break-word' }}
                  >
                    <Mail size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
                    <span>{data?.settings.contactEmail || 'desk@forgeiron.gym'}</span>
                  </a>
                )}
                <a
                  href={
                    data?.settings.googleMapsUrl ||
                    `https://maps.google.com/?q=${encodeURIComponent(
                      data?.settings.address || '100 Feet Road, Indiranagar, Bengaluru 560038'
                    )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    width: 'fit-content',
                    whiteSpace: 'nowrap',
                    color: 'var(--accent)',
                    fontWeight: 600,
                  }}
                >
                  <MapPin size={13} style={{ flexShrink: 0 }} />
                  <span>Open in Maps</span>
                  <ExternalLink size={12} style={{ flexShrink: 0 }} />
                </a>
                {(data?.settings.instagramUrl ||
                  data?.settings.youtubeUrl ||
                  data?.settings.facebookUrl ||
                  data?.settings.xUrl) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    {data?.settings.instagramUrl && (
                      <a
                        href={data.settings.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="expand-pill-btn expand-pill-instagram"
                        aria-label="Instagram"
                        title="Instagram"
                      >
                        <span className="expand-pill-btn__icon">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                          </svg>
                        </span>
                        <span className="expand-pill-btn__text">Instagram</span>
                      </a>
                    )}
                    {data?.settings.youtubeUrl && (
                      <a
                        href={data.settings.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="expand-pill-btn expand-pill-youtube"
                        aria-label="YouTube"
                        title="YouTube"
                      >
                        <span className="expand-pill-btn__icon">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                          </svg>
                        </span>
                        <span className="expand-pill-btn__text">YouTube</span>
                      </a>
                    )}
                    {data?.settings.facebookUrl && (
                      <a
                        href={data.settings.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="expand-pill-btn expand-pill-facebook"
                        aria-label="Facebook"
                        title="Facebook"
                      >
                        <span className="expand-pill-btn__icon">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                          </svg>
                        </span>
                        <span className="expand-pill-btn__text">Facebook</span>
                      </a>
                    )}
                    {data?.settings.xUrl && (
                      <a
                        href={data.settings.xUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="expand-pill-btn expand-pill-x"
                        aria-label="X / Twitter"
                        title="X / Twitter"
                      >
                        <span className="expand-pill-btn__icon">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                        </span>
                        <span className="expand-pill-btn__text">Twitter</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                paddingTop: 16,
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
              }}
            >
              <strong>{data?.settings.gymName || 'FORGE & IRON'}</strong>
              {data?.settings.address ? ` · ${data.settings.address}` : ''}
            </div>
          </div>
        </div>

        {/* Bottom Black Compliance Bar */}
        <div className="band-black" style={{ padding: '14px 0', fontSize: '0.78rem', color: '#a8a398' }}>
          <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>© 2026 {data?.settings.gymName || 'FORGE & IRON'} Athletic Club. All rights reserved.</span>
            <span className="mono">GSTIN: {(data?.settings as any)?.gstin || '29AABCF4829K1Z5'} · Bengaluru, India</span>
          </div>
        </div>
      </footer>

      {reviewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Give Us a Review"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            backgroundColor: 'rgba(15, 17, 21, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="panel"
            style={{
              width: '100%',
              maxWidth: 460,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Give Us a Review</h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Sent privately to club administration — never posted publicly.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-label="Close review modal"
                onClick={() => setReviewModalOpen(false)}
                style={{ padding: '0 10px' }}
              >
                <X size={16} />
              </button>
            </div>

            {reviewError && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--accent)',
                  color: 'var(--accent)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                {reviewError}
                {!user && (
                  <div style={{ marginTop: 8 }}>
                    <Link to="/login" className="btn btn-primary btn-sm" onClick={() => setReviewModalOpen(false)}>
                      Sign In as Active Member
                    </Link>
                  </div>
                )}
              </div>
            )}

            {reviewSuccess && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.45)',
                  color: '#047857',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                }}
              >
                {reviewSuccess}
              </div>
            )}

            <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" style={{ marginBottom: 6 }}>
                  Rating
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      style={{
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '6px 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <Star
                        size={18}
                        color="#f59e0b"
                        fill={starVal <= reviewRating ? '#f59e0b' : 'transparent'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="public-review-comment">
                  Your Review
                </label>
                <textarea
                  id="public-review-comment"
                  className="input"
                  rows={4}
                  placeholder="Share your training experience, facility feedback, or suggestions..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  required
                  style={{ resize: 'vertical', padding: '10px 12px', minHeight: 96 }}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={reviewSubmitting}>
                {reviewSubmitting ? 'Sending...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      )}

      <AthleteBadgesModal
        athlete={selectedAthleteBadges}
        onClose={() => setSelectedAthleteBadges(null)}
      />
    </div>
  );
}
