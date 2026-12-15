import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  Flame,
  Calendar,
  Clock,
  MapPin,
  Trophy,
  ArrowRight,
  Check,
  Shield,
  Users,
} from 'lucide-react';
import { apiFetch, getStoredUser } from '../api';
import ThemeToggle from '../components/ThemeToggle';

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
            <a href="#schedule">Schedule &amp; Events</a>
            <a href="#leaderboard">Leaderboard</a>
            <a href="#memberships">Memberships</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/portal'}
                className="btn btn-primary btn-sm"
              >
                {user.role === 'admin' ? 'Admin Panel' : 'Member Portal'}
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

      {/* Hero Section */}
      <section className="hero-backdrop" style={{ padding: '72px 0 64px' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
            gap: 48,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <h1
              style={{
                fontSize: 'clamp(2.4rem, 4.8vw, 3.85rem)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
              }}
            >
              Train daily. Build unbroken streaks.
            </h1>
            <p
              style={{
                fontSize: '1.125rem',
                color: 'var(--text-secondary)',
                maxWidth: '48ch',
              }}
            >
              Check in every session, climb the club leaderboard, reserve coach-led classes,
              and track your membership dues in one unified portal.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 4 }}>
              <Link
                to={user ? (user.role === 'admin' ? '/admin' : '/portal') : '/login'}
                className="btn btn-primary"
              >
                {user ? 'Open Dashboard' : 'Member & Admin Login'}
                <ArrowRight size={17} />
              </Link>
              <a href="#schedule" className="btn btn-secondary">
                Explore Classes &amp; Timings
              </a>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 28,
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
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

          {/* Signature Live Club Pulse Card */}
          <div className="panel" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Live Streak Leaders</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Consecutive daily gym check-ins
                </p>
              </div>
              <span className="badge badge-accent tabular">
                <Flame size={14} />
                {loading ? 'Loading...' : `${data?.stats.activeMembers ?? 0} Active Athletes`}
              </span>
            </div>

            {error && (
              <p style={{ color: 'var(--status-danger)', fontSize: '0.875rem' }}>{error}</p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {loading && (
                <>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Loading live streak leaders...
                  </p>
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="skeleton"
                      style={{ height: 54, borderRadius: 'var(--radius-md)' }}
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
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`rank-chip ${idx === 0 ? 'is-top' : ''}`}>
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
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{member.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {member.goal}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      className="mono tabular"
                      style={{ fontWeight: 700, color: 'var(--accent)', fontSize: '0.95rem' }}
                    >
                      {member.currentStreak}d streak
                    </div>
                    <div
                      className="mono tabular"
                      style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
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
                paddingTop: 8,
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span>Check in daily from your Member Portal</span>
              <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Log Today&apos;s Session
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Club Facilities Visual Strip */}
      <section style={{ padding: '48px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: 20,
          }}
        >
          <div className="panel panel-interactive" style={{ overflow: 'hidden' }}>
            <img
              src="/images/gym-floor.jpg"
              alt="Forge & Iron Main Barbell Floor"
              style={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }}
            />
            <div style={{ padding: 20 }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Main Lifting Platform</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Calibrated plates, Olympic squat racks, and dedicated deadlift platforms.
              </p>
            </div>
          </div>
          <div className="panel panel-interactive" style={{ overflow: 'hidden' }}>
            <img
              src="/images/training-zone.jpg"
              alt="Forge & Iron Conditioning Turf"
              style={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }}
            />
            <div style={{ padding: 20 }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Turf &amp; Conditioning Zone</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Concept2 rowers, heavy sleds, kettlebells, and coach-led metabolic sessions.
              </p>
            </div>
          </div>
        </div>
      </section>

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

      {/* Membership Plans */}
      <section id="memberships" style={{ padding: '64px 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 700 }}>
              Membership Tiers
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Automated fee due reminders, transparent renewals, and full portal access.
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
                <div key={n} className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="skeleton" style={{ height: 22, width: '60%' }} />
                  <div className="skeleton" style={{ height: 34, width: '45%' }} />
                  <div className="skeleton" style={{ height: 70, width: '100%' }} />
                </div>
              ))}
            {!loading &&
              (data?.settings.plans || []).map((plan, i) => (
              <div
                key={plan.name}
                className="panel panel-interactive"
                style={{
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 20,
                  borderColor: i === 1 ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: i === 1 ? '0 0 0 1px var(--accent), var(--shadow-card)' : undefined,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 600 }}>{plan.name}</h3>
                    {i === 1 && <span className="badge badge-accent">Popular</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="mono tabular" style={{ fontSize: '2rem', fontWeight: 700 }}>
                      ₹{plan.price.toLocaleString('en-IN')}
                    </span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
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
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Check size={15} color="var(--status-ok)" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to="/login?mode=register" className="btn btn-secondary" style={{ width: '100%' }}>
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
          </div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Shield size={14} color="var(--accent)" />
              Member &amp; Admin Portal
            </Link>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={14} color="var(--accent)" />
              Leaderboard
            </Link>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color="var(--accent)" />
              Class Booking
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
