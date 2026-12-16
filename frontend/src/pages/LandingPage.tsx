import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  Flame,
  Clock,
  MapPin,
  ArrowRight,
  Check,
  Shield,
  Users,
} from 'lucide-react';
import { apiFetch, getStoredUser } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import TrainerShowcase from '../components/TrainerShowcase';

interface PublicOverview {
  settings: {
    gymName: string;
    subtitle: string;
    openHours: string;
    address: string;
    contactEmail: string;
    contactPhone: string;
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
  const [error, setError] = useState('');
  const user = getStoredUser();

  useEffect(() => {
    apiFetch<PublicOverview>('/public/overview')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredClasses =
    data?.classes.filter((c) => (filter === 'All' ? true : c.category === filter)) || [];

  return (
    <div>
      {/* Topbar */}
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Dumbbell size={18} />
            </span>
            <span>{data?.settings.gymName || 'FORGE & IRON'}</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <a href="#trainers">Trainers</a>
            <a href="#schedule">Schedule &amp; Events</a>
            <a href="#leaderboard">Leaderboard</a>
            <a href="#memberships">Memberships</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            {user ? (
              <Link
                to={
                  user.role === 'admin'
                    ? '/admin'
                    : user.role === 'trainer' || user.role === 'worker'
                    ? '/staff'
                    : '/portal'
                }
                className="btn btn-primary btn-sm"
              >
                {user.role === 'admin'
                  ? 'Admin Panel'
                  : user.role === 'trainer' || user.role === 'worker'
                  ? 'Staff & Trainer Portal'
                  : 'Member Portal'}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign In
                </Link>
                <Link to="/login?mode=register" className="btn btn-primary btn-sm">
                  Join Club
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Live Announcement Bar */}
      {data?.settings.announcement && (
        <div
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderBottom: '1px solid rgba(232, 93, 38, 0.28)',
            padding: '10px 0',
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

      {/* Full-Bleed Dark Editorial Hero Section */}
      <section
        style={{
          padding: '72px 0 68px',
          backgroundImage:
            'linear-gradient(105deg, rgba(11,11,14,0.92) 0%, rgba(11,11,14,0.78) 52%, rgba(11,11,14,0.68) 100%), url(/images/gym-floor.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: 'var(--text-on-obsidian)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))',
            gap: 44,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <h1
              style={{
                fontSize: 'clamp(2.5rem, 5vw, 4.1rem)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: 'var(--text-on-obsidian)',
              }}
            >
              Train daily. Build{' '}
              <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, color: 'var(--accent)' }}>
                unbroken
              </span>{' '}
              streaks.
            </h1>
            <p
              style={{
                fontSize: '1.1rem',
                color: 'rgba(245, 242, 235, 0.8)',
                maxWidth: '46ch',
              }}
            >
              Scan the reception QR every session, follow body-tailored workout splits with live
              calorie burn, reserve coach-led classes, and manage dues in one athletic club portal.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 4 }}>
              <Link
                to={user ? (user.role === 'admin' ? '/admin' : '/portal') : '/login'}
                className="btn btn-primary"
              >
                {user ? 'Open Dashboard' : 'Member & Admin Login'}
                <ArrowRight size={17} />
              </Link>
              <a
                href="#schedule"
                className="btn btn-secondary"
                style={{
                  backgroundColor: 'rgba(245, 242, 235, 0.08)',
                  borderColor: 'rgba(245, 242, 235, 0.24)',
                  color: 'var(--text-on-obsidian)',
                }}
              >
                Explore Classes &amp; Timings
              </a>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 24,
                paddingTop: 14,
                borderTop: '1px solid rgba(245, 242, 235, 0.14)',
                color: 'rgba(245, 242, 235, 0.75)',
                fontSize: '0.875rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="var(--accent)" />
                {data?.settings.openHours || 'Mon–Sat 5:30 AM – 10:30 PM'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="var(--accent)" />
                {data?.settings.address || 'Indiranagar, Bengaluru'}
              </span>
            </div>
          </div>

          {/* Frosted Glass Live Club Pulse Card */}
          <div className="glass-card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-on-obsidian)' }}>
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      className={`rank-chip ${idx === 0 ? 'is-top' : ''}`}
                      style={{
                        backgroundColor: idx === 0 ? 'rgba(232, 93, 38, 0.25)' : 'rgba(255,255,255,0.1)',
                        color: idx === 0 ? '#ff8a5b' : '#f5f2eb',
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <div
                      style={{
                        width: 34,
                        height: 34,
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
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--text-on-obsidian)' }}>
                        {member.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted-on-obsidian)' }}>
                        {member.goal}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      className="mono tabular"
                      style={{ fontWeight: 700, color: '#ff7f4d', fontSize: '0.95rem' }}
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
              <Link to="/login" style={{ color: '#ff7f4d', fontWeight: 600 }}>
                Log Today&apos;s Session
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial 3-Pillar Club Standards Strip */}
      <section style={{ padding: '44px 0', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: 28,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>01</span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>QR Attendance &amp; Streaks</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Scan the front-desk QR code to log daily attendance, protect your streak, and climb the club leaderboard.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>02</span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Smart Workout &amp; Calorie Engine</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              PPL, Upper/Lower, or Custom body-part splits tailored to your age, height, weight, and goal with live form guides.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>03</span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Transparent Billing &amp; Classes</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Reserve floor classes in 1 click, pay at the counter or via WhatsApp scanner, and track bills effortlessly.
            </p>
          </div>
        </div>
      </section>

      {/* Club Facilities Visual Strip */}
      <section style={{ padding: '48px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 20,
          }}
        >
          {(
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
            ]
          ).map((img: any) => (
            <div key={img.id} className="panel panel-interactive" style={{ overflow: 'hidden' }}>
              <img
                src={img.url}
                alt={img.title}
                style={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }}
              />
              <div style={{ padding: 20 }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>{img.title}</h3>
                {img.caption && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {img.caption}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Coaching Team & Trainers Section */}
      {((data?.settings as any)?.trainers?.length ?? 0) > 0 && (
        <section id="trainers" style={{ padding: '64px 0', borderTop: '1px solid var(--border-subtle)' }}>
          <div className="container">
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 700 }}>
                Certified Coaches &amp; Trainers
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
                Train under specialized strength, Olympic lifting, metabolic conditioning, and recovery coaches.
              </p>
            </div>
            <TrainerShowcase trainers={(data?.settings as any)?.trainers || []} />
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
            <div className="pill-group">
              {(['All', 'Class', 'Event', 'Workshop'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-ghost'}`}
                >
                  {tab}
                </button>
              ))}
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
              filteredClasses.map((cls) => (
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
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Athlete</th>
                  <th>Training Focus</th>
                  <th>Current Streak</th>
                  <th>Longest Streak</th>
                  <th>Total Check-Ins</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-secondary)' }}>
                      Loading consistency leaderboard...
                    </td>
                  </tr>
                ) : (
                  (data?.leaderboardPreview || []).map((m, idx) => (
                  <tr key={m.id}>
                    <td className="mono tabular" style={{ fontWeight: 700, color: idx === 0 ? 'var(--accent)' : 'var(--text-secondary)' }}>
                      #{idx + 1}
                    </td>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.goal}</td>
                    <td>
                      <span className="badge badge-accent mono tabular">
                        <Flame size={13} />
                        {m.currentStreak} days
                      </span>
                    </td>
                    <td className="mono tabular">{m.longestStreak} days</td>
                    <td className="mono tabular">{m.totalCheckIns}</td>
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
          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 700, color: 'var(--text-on-obsidian)' }}>
              Membership Tiers
            </h2>
            <p style={{ color: 'var(--text-muted-on-obsidian)', marginTop: 6 }}>
              Automated fee due reminders, transparent INR renewals, and full member portal access.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
              gap: 18,
            }}
          >
            {loading &&
              [1, 2, 3, 4].map((n) => (
                <div key={n} className="obsidian-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="skeleton" style={{ height: 22, width: '60%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                  <div className="skeleton" style={{ height: 34, width: '45%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                  <div className="skeleton" style={{ height: 70, width: '100%', backgroundColor: 'rgba(255,255,255,0.08)' }} />
                </div>
              ))}
            {!loading &&
              (data?.settings.plans || []).map((plan, i) => (
              <div
                key={plan.name}
                className="obsidian-card panel-interactive"
                style={{
                  padding: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 22,
                  borderColor: i === 1 ? 'var(--accent)' : 'rgba(245, 242, 235, 0.12)',
                  boxShadow: i === 1 ? '0 0 0 1px var(--accent), var(--shadow-elevated)' : undefined,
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
                  to="/login?mode=register"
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
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '40px 0',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20,
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
              {data?.settings.gymName || 'FORGE & IRON'}
            </strong>
            <span>{data?.settings.address} · {data?.settings.openHours}</span>
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              GSTIN: {(data?.settings as any)?.gstin || '29AABCF4829K1Z5'} · Emergency Desk: {data?.settings.contactPhone || '+91 80 4120 8800'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link to="/legal#terms">Terms</Link>
            <Link to="/legal#privacy">Privacy (DPDP)</Link>
            <Link to="/legal#waiver">Liability Waiver</Link>
            <Link to="/legal#refunds">Refunds</Link>
            <Link to="/legal#safety">Safety Rules</Link>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Shield size={14} color="var(--accent)" />
              Portal Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
