import { useMemo } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import AnimatedSelect from './official/AnimatedSelect';

export type GlassTimeframe = 'day' | 'week' | 'month';
export type GlassTimeOfDay = 'all' | 'morning' | 'afternoon' | 'evening';
export type GlassCategory = 'All' | 'Class' | 'Event' | 'Workshop';

const ORDERED_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const JS_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const CATEGORY_OPTIONS = [
  { value: 'All', label: 'All Types' },
  { value: 'Class', label: 'Classes Only' },
  { value: 'Event', label: 'Events Only' },
  { value: 'Workshop', label: 'Workshops Only' },
];

const TIME_OPTIONS = [
  { value: 'all', label: 'Any Time' },
  { value: 'morning', label: 'Morning (<12 PM)' },
  { value: 'afternoon', label: 'Afternoon (12–5 PM)' },
  { value: 'evening', label: 'Evening (5 PM+)' },
];

interface GlassCalendarProps {
  timeframe: GlassTimeframe;
  onTimeframeChange: (tf: GlassTimeframe) => void;
  selectedDay: string;
  onSelectDay: (day: string) => void;
  selectedMonth: string; // YYYY-MM
  onSelectMonth: (month: string) => void;
  categoryFilter: GlassCategory;
  onCategoryChange: (cat: GlassCategory) => void;
  timeOfDay: GlassTimeOfDay;
  onTimeOfDayChange: (t: GlassTimeOfDay) => void;
  search: string;
  onSearchChange: (s: string) => void;
  /** Days of week that have at least one matching class/event (lowercase). */
  daysWithEvents?: Set<string>;
}

function getMondayOfCurrentWeek(baseDate: Date): Date {
  const d = new Date(baseDate);
  const jsDay = d.getDay();
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + diff);
  return d;
}

function shiftMonth(yyyyMm: string, delta: number): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const d = new Date(y, (m - 1) + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Glass Calendar inspired by 21st.dev @ravikatiyar162/components/glass-calendar
 * Frosted glassmorphism schedule switcher with Day / Weekly / Monthly tabs,
 * animated 7-day date strip with event indicator dots, and integrated filters.
 */
export default function GlassCalendar({
  timeframe,
  onTimeframeChange,
  selectedDay,
  onSelectDay,
  selectedMonth,
  onSelectMonth,
  categoryFilter,
  onCategoryChange,
  timeOfDay,
  onTimeOfDayChange,
  search,
  onSearchChange,
  daysWithEvents,
}: GlassCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayName = JS_WEEKDAYS[today.getDay()];

  const weekDates = useMemo(() => {
    const monday = getMondayOfCurrentWeek(today);
    return ORDERED_WEEKDAYS.map((dayName, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      return {
        dayName,
        short: dayName.slice(0, 1),
        short3: dayName.slice(0, 3),
        dateNum: d.getDate(),
        isToday: dayName === todayName,
        hasEvent: daysWithEvents ? daysWithEvents.has(dayName.toLowerCase()) : false,
      };
    });
  }, [today, todayName, daysWithEvents]);

  const activeIdx = ORDERED_WEEKDAYS.indexOf(selectedDay as (typeof ORDERED_WEEKDAYS)[number]);

  const handlePrev = () => {
    if (timeframe === 'month') {
      onSelectMonth(shiftMonth(selectedMonth, -1));
    } else {
      const nextIdx = (activeIdx - 1 + 7) % 7;
      onSelectDay(ORDERED_WEEKDAYS[nextIdx]);
    }
  };

  const handleNext = () => {
    if (timeframe === 'month') {
      onSelectMonth(shiftMonth(selectedMonth, 1));
    } else {
      const nextIdx = (activeIdx + 1) % 7;
      onSelectDay(ORDERED_WEEKDAYS[nextIdx]);
    }
  };

  return (
    <section className="gcal-card" aria-label="Schedule calendar and filters">
      {/* Top Row: Segmented View Switcher + Prev/Next */}
      <div className="gcal-top">
        <div className="gcal-tabs" role="group" aria-label="Timeframe filter">
          {(
            [
              ['day', 'Day'],
              ['week', 'Weekly'],
              ['month', 'Monthly'],
            ] as const
          ).map(([key, label]) => {
            const isActive = timeframe === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTimeframeChange(key)}
                className={`gcal-tab${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
              >
                {isActive && (
                  <motion.span
                    layoutId="gcal-tab-pill"
                    className="gcal-tab-bg"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  />
                )}
                <span className="gcal-tab-label">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="gcal-nav">
          <button
            type="button"
            className="gcal-circle-btn"
            onClick={handlePrev}
            aria-label={timeframe === 'month' ? 'Previous month' : 'Previous day'}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="gcal-circle-btn"
            onClick={handleNext}
            aria-label={timeframe === 'month' ? 'Next month' : 'Next day'}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Month / Year Heading */}
      <div className="gcal-heading-row">
        <div>
          <h2 className="gcal-month">{formatMonthLabel(selectedMonth)}</h2>
          <p className="gcal-sub">
            {timeframe === 'day'
              ? `Showing schedule for ${selectedDay}${selectedDay === todayName ? ' (Today)' : ''}`
              : timeframe === 'week'
              ? 'Showing full 7-day weekly timetable'
              : `Showing sessions & events in ${formatMonthLabel(selectedMonth)}`}
          </p>
        </div>

        {timeframe === 'month' && (
          <input
            type="month"
            className="gcal-month-input"
            aria-label="Choose month"
            value={selectedMonth}
            onChange={(e) => {
              if (e.target.value) onSelectMonth(e.target.value);
            }}
          />
        )}
      </div>

      {/* 7-Day Glass Date Strip */}
      {timeframe === 'day' && (
        <div className="gcal-strip" role="group" aria-label="Select weekday">
          {weekDates.map((d) => {
            const isSelected = selectedDay === d.dayName;
            return (
              <button
                key={d.dayName}
                type="button"
                onClick={() => onSelectDay(d.dayName)}
                title={d.isToday ? `${d.dayName} (Today)` : d.dayName}
                className={`gcal-day${isSelected ? ' is-selected' : ''}${d.isToday ? ' is-today' : ''}`}
                aria-pressed={isSelected}
              >
                <span className="gcal-day-letter">{d.short3}</span>
                <span className="gcal-day-circle">
                  {isSelected && (
                    <motion.span
                      layoutId="gcal-day-glow"
                      className="gcal-day-bg"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    />
                  )}
                  <span className="gcal-day-num">{d.dateNum}</span>
                </span>
                <span
                  className={`gcal-dot${d.hasEvent ? ' is-visible' : ''}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Search + Category/Time Filters */}
      <div className="gcal-filters">
        <div className="gcal-search-wrap">
          <Search size={15} className="gcal-search-icon" aria-hidden="true" />
          <input
            className="gcal-search-input"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search class, coach, or focus..."
            aria-label="Search classes and events"
          />
        </div>

        <div className="gcal-selects">
          <AnimatedSelect
            value={categoryFilter}
            options={CATEGORY_OPTIONS}
            onChange={(v) => onCategoryChange(v as GlassCategory)}
            ariaLabel="Filter by category"
            itemHeight={38}
            triggerHeight={40}
          />
          <AnimatedSelect
            value={timeOfDay}
            options={TIME_OPTIONS}
            onChange={(v) => onTimeOfDayChange(v as GlassTimeOfDay)}
            ariaLabel="Filter by time of day"
            itemHeight={38}
            triggerHeight={40}
          />
        </div>
      </div>
    </section>
  );
}
