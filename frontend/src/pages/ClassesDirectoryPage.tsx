import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Dumbbell,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiFetch, getStoredUser } from '../api';
import ThemeToggle from '../components/ThemeToggle';
import BrandLoader from '../components/BrandLoader';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

type TimeframeFilter = 'day' | 'week' | 'month';
type TimeOfDayFilter = 'all' | 'morning' | 'afternoon' | 'evening';

function getTimeBucket(startTime: string): TimeOfDayFilter {
  const hh = Number(String(startTime || '09:00').split(':')[0]);
  if (hh < 12) return 'morning';
  if (hh < 17) return 'afternoon';
  return 'evening';
}

export default function ClassesDirectoryPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [gymName, setGymName] = useState('FORGE & IRON');
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('day');
  const [selectedDay, setSelectedDay] = useState<string>(() => WEEKDAYS[new Date().getDay()]);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Class' | 'Event' | 'Workshop'>('All');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayFilter>('all');
  const [search, setSearch] = useState('');
  const user = getStoredUser();

  useEffect(() => {
    apiFetch<{ classes: any[]; settings?: { gymName?: string } }>('/public/overview')
      .then((res) => {
        setClasses(res.classes || []);
        if (res.settings?.gymName) setGymName(res.settings.gymName);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = classes.filter((cls) => {
    if (categoryFilter !== 'All' && cls.category !== categoryFilter) return false;
    if (timeOfDay !== 'all' && getTimeBucket(cls.startTime) !== timeOfDay) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${cls.title} ${cls.description} ${cls.trainer} ${cls.location}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (timeframe === 'day') {
      const todayIso = new Date().toISOString().slice(0, 10);
      const dayMatches = String(cls.dayOfWeek || '').toLowerCase() === selectedDay.toLowerCase();
      const dateMatches = selectedDay === WEEKDAYS[new Date().getDay()] && cls.date === todayIso;
      return dayMatches || dateMatches;
    }

    if (timeframe === 'month') {
      if (cls.date) return String(cls.date).startsWith(selectedMonth);
      return true;
    }

    // 'week' shows full 7-day weekly schedule
    return true;
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-icon">
              <Dumbbell size={18} />
            </span>
            <span>{gymName}</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link to="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} />
              Back to Home
            </Link>
            <Link
              to={
                user
                  ? user.role === 'admin'
                    ? '/admin?tab=classes'
                    : user.role === 'trainer' || user.role === 'worker'
                    ? '/staff?tab=classes'
                    : '/portal?tab=classes'
                  : '/login'
              }
              className="btn btn-primary btn-sm"
            >
              {user ? 'Reserve in Portal' : 'Sign In to Book'}
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '36px 24px 72px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <span className="badge badge-accent">Full Schedule Directory</span>
          <h1 style={{ fontFamily: 'var(--font-slab)', fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 400, textTransform: 'uppercase', marginTop: 8 }}>
            All Classes, Events &amp; Workshops
          </h1>
          <div className="accent-rule" />
          <p style={{ color: 'var(--text-secondary)', maxWidth: '62ch' }}>
            Filter by <strong>Day</strong> (default), <strong>Week</strong>, or <strong>Month</strong>, inspect session timings, coach, and what will be done in each class.
          </p>
        </div>

        {/* Timeframe + Category + Time-of-day Controls */}
        <div className="panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            {/* Day / Week / Month Primary Filter (Day default) */}
            <div className="pill-group" role="group" aria-label="Timeframe filter">
              {(
                [
                  ['day', 'Day View'],
                  ['week', 'Weekly Schedule'],
                  ['month', 'Monthly View'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTimeframe(key)}
                  className={`btn btn-sm ${timeframe === key ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <Calendar size={14} />
                  {label}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <div className="pill-group" role="group" aria-label="Category filter">
              {(['All', 'Class', 'Event', 'Workshop'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`btn btn-sm ${categoryFilter === cat ? 'btn-primary' : 'btn-ghost'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Day Picker when Day View is active */}
          {timeframe === 'day' && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginRight: 4 }}>
                Select Day:
              </span>
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`btn btn-sm ${selectedDay === day ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {day.slice(0, 3)}
                  {day === WEEKDAYS[new Date().getDay()] ? ' (Today)' : ''}
                </button>
              ))}
            </div>
          )}

          {/* Month Picker when Monthly View is active */}
          {timeframe === 'month' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Select Month:
              </span>
              <input
                type="month"
                className="input"
                style={{ maxWidth: 190, minHeight: 36 }}
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
              />
            </div>
          )}

          {/* Time-of-Day + Search */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  ['all', 'All Times'],
                  ['morning', 'Morning (<12 PM)'],
                  ['afternoon', 'Afternoon (12–5 PM)'],
                  ['evening', 'Evening (5 PM+)'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTimeOfDay(k)}
                  className={`btn btn-sm ${timeOfDay === k ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
              <Search size={15} style={{ position: 'absolute', left: 11, top: 13, color: 'var(--text-muted)' }} />
              <input
                className="input"
                style={{ paddingLeft: 34 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search class, coach, or focus..."
              />
            </div>
          </div>
        </div>

        {loading ? (
          <BrandLoader label="Loading Full Class Schedule" sublabel="Fetching all classes, events, and workshops..." />
        ) : filtered.length === 0 ? (
          <div className="panel" style={{ padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
              No classes or events match this {timeframe === 'day' ? `day (${selectedDay})` : 'filter'}.
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {timeframe === 'day' && (
                <button type="button" onClick={() => setTimeframe('week')} className="btn btn-primary btn-sm">
                  Switch to Weekly Schedule
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('All');
                  setTimeOfDay('all');
                  setSearch('');
                }}
                className="btn btn-secondary btn-sm"
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
              gap: 18,
            }}
          >
            {filtered.map((cls) => (
              <article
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

                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{cls.title}</h2>

                  {/* What Will Be Done */}
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.86rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'flex-start',
                    }}
                  >
                    <Sparkles size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        What Will Be Done:
                      </strong>
                      <div style={{ marginTop: 2 }}>{cls.description}</div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    paddingTop: 12,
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
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={13} color="var(--accent)" />
                      {cls.location}
                    </span>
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
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
