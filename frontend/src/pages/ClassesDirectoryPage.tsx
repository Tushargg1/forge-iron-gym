import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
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
      <PublicHeader gymName={gymName} />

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

        {/* Clean Minimal Schedule Filters */}
        <div className="panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* 1. Search */}
          <div style={{ position: 'relative', width: '100%' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search class, coach, or focus..."
              aria-label="Search classes and events"
            />
          </div>

          {/* 2. View Switcher: Day / Week / Month (3 equal columns, never wraps) */}
          <div
            className="pill-group"
            role="group"
            aria-label="Timeframe filter"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              width: '100%',
            }}
          >
            {(
              [
                ['day', 'Day View'],
                ['week', 'Weekly'],
                ['month', 'Monthly'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTimeframe(key)}
                className={`btn btn-sm ${timeframe === key ? 'btn-primary' : 'btn-ghost'}`}
                style={{ width: '100%', padding: '0 8px', whiteSpace: 'nowrap' }}
              >
                <Calendar size={13} />
                {label}
              </button>
            ))}
          </div>

          {/* 3. Contextual Day / Month Strip */}
          {timeframe === 'day' && (
            <div
              role="group"
              aria-label="Select weekday"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 4,
              }}
            >
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                const isToday = day === WEEKDAYS[new Date().getDay()];
                const active = selectedDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    title={isToday ? `${day} (Today)` : day}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      width: '100%',
                      padding: '0 4px',
                      minHeight: 34,
                      fontSize: '0.78rem',
                      borderColor: !active && isToday ? 'var(--accent)' : undefined,
                      color: !active && isToday ? 'var(--accent)' : undefined,
                    }}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          {timeframe === 'month' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Month
              </span>
              <input
                type="month"
                className="input"
                style={{ maxWidth: 200, minHeight: 38 }}
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
              />
            </div>
          )}

          {/* 4. Type & Time Dropdowns (clean 2-column row) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <select
              className="select"
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | 'Class' | 'Event' | 'Workshop')}
              style={{ minHeight: 38, fontSize: '0.85rem' }}
            >
              <option value="All">All Types</option>
              <option value="Class">Classes Only</option>
              <option value="Event">Events Only</option>
              <option value="Workshop">Workshops Only</option>
            </select>

            <select
              className="select"
              aria-label="Filter by time of day"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value as TimeOfDayFilter)}
              style={{ minHeight: 38, fontSize: '0.85rem' }}
            >
              <option value="all">Any Time</option>
              <option value="morning">Morning (&lt;12 PM)</option>
              <option value="afternoon">Afternoon (12–5 PM)</option>
              <option value="evening">Evening (5 PM+)</option>
            </select>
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
