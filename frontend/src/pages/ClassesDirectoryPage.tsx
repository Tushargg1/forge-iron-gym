import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import PublicHeader from '../components/PublicHeader';
import BrandLoader from '../components/BrandLoader';
import GlassCalendar from '../components/GlassCalendar';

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

  const daysWithEvents = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((cls) => {
      if (cls.dayOfWeek) set.add(String(cls.dayOfWeek).toLowerCase());
    });
    return set;
  }, [classes]);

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

      <main className="container page-main" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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

        {/* Frosted Glass Calendar & Filters */}
        <GlassCalendar
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          selectedMonth={selectedMonth}
          onSelectMonth={setSelectedMonth}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          search={search}
          onSearchChange={setSearch}
          daysWithEvents={daysWithEvents}
        />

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
