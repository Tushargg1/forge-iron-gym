import * as React from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, Flame } from 'lucide-react';

export interface FocusSession {
  id: string;
  title: string;
  /** Calories burned or active minutes shown per session. */
  value: number;
  startedAt?: string;
}

export interface FocusDay {
  /** ISO calendar date: YYYY-MM-DD. */
  date: string;
  sessions: FocusSession[];
}

export interface FocusCityProps {
  days: FocusDay[];
  endDate?: string;
  title?: string;
  description?: string;
  defaultWeeks?: 4 | 12;
  unitLabel?: string;
  onDaySelect?: (day: FocusDay) => void;
}

type Block = { day: FocusDay; value: number; column: number; row: number; future: boolean };

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString().slice(0, 10);
const parse = (date: string) => new Date(`${date}T00:00:00.000Z`);
const shift = (date: string, days: number) => iso(new Date(parse(date).getTime() + days * DAY_MS));
const sumOf = (day: FocusDay) =>
  day.sessions.reduce((sum, s) => sum + Math.max(0, Number.isFinite(s.value) ? s.value : 0), 0);
const dateLabel = (date: string) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parse(date));
const shortDate = (date: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parse(date));
const level = (val: number) =>
  val === 0 ? 0 : val < 150 ? 1 : val < 300 ? 2 : val < 450 ? 3 : 4;

function calendar(days: FocusDay[], endDate: string, weeks: number): Block[] {
  const endDay = (parse(endDate).getUTCDay() + 6) % 7;
  const first = shift(endDate, -endDay - (weeks - 1) * 7);
  const map = new Map(days.map((d) => [d.date, d]));
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const date = shift(first, index);
    const day = map.get(date) ?? { date, sessions: [] };
    return {
      day,
      value: sumOf(day),
      column: Math.floor(index / 7),
      row: index % 7,
      future: date > endDate,
    };
  });
}

function useAppTheme(): 'light' | 'dark' {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light'
  );

  React.useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  return theme;
}

/**
 * Adapted from 21st.dev "Focus City" (https://21st.dev/@ibrandify/components/focus-city)
 * Locked to 2D heatmap view with interactive day inspection & session breakdown.
 */
export function FocusCity({
  days,
  endDate,
  title = 'Workout Consistency',
  description = 'One day. One square. Track your daily calorie burn.',
  defaultWeeks,
  unitLabel = 'kcal',
  onDaySelect,
}: FocusCityProps) {
  const appTheme = useAppTheme();
  const today = iso(new Date());
  const validDays = React.useMemo(
    () => days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && !Number.isNaN(parse(d.date).getTime())),
    [days]
  );
  const lastDate = endDate ?? validDays.map((d) => d.date).sort().at(-1) ?? today;
  const [weeks, setWeeks] = React.useState<4 | 12>(defaultWeeks ?? 12);
  const [manualRange, setManualRange] = React.useState(false);
  const [selected, setSelected] = React.useState(lastDate);
  const [width, setWidth] = React.useState(640);
  const [hover, setHover] = React.useState<{ date: string; x: number; y: number } | null>(null);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  React.useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const measure = () => {
      const nextWidth = Math.max(240, el.getBoundingClientRect().width);
      setWidth(nextWidth);
      if (defaultWeeks === undefined && !manualRange) {
        setWeeks(nextWidth < 480 ? 4 : 12);
      }
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, [defaultWeeks, manualRange]);

  const blocks = React.useMemo(() => calendar(validDays, lastDate, weeks), [validDays, lastDate, weeks]);
  const available = React.useMemo(() => blocks.filter((b) => !b.future), [blocks]);
  const active = available.find((b) => b.day.date === selected) ?? available.at(-1)!;
  const activeIndex = available.findIndex((b) => b.day.date === active.day.date);
  const hovered = blocks.find((b) => b.day.date === hover?.date);
  const total = available.reduce((sum, b) => sum + b.value, 0);

  let streak = 0;
  let bestStreak = 0;
  for (const b of available) {
    streak = b.value > 0 ? streak + 1 : 0;
    bestStreak = Math.max(streak, bestStreak);
  }

  const height = width < 480 ? 210 : 230;
  const columns = blocks.length / 7;
  const cell = Math.min(28, (width - 54) / columns, (height - 44) / 7);
  const gap = Math.max(3, cell * 0.16);
  const flatX = (width - columns * cell) / 2 + 14;
  const flatY = (height - 7 * cell) / 2 + 8;

  const selectDay = (day: FocusDay) => {
    setSelected(day.date);
    setHover(null);
    onDaySelect?.(day);
  };
  const moveDay = (offset: number) => {
    const next = available[activeIndex + offset];
    if (next) selectDay(next.day);
  };
  const pointerPosition = (event: React.PointerEvent) => {
    const rect = plotRef.current!.getBoundingClientRect();
    return {
      x: Math.max(8, Math.min(width - 156, event.clientX - rect.left + 12)),
      y: Math.max(4, Math.min(height - 58, event.clientY - rect.top - 52)),
    };
  };

  return (
    <section className="focus-city" data-theme={appTheme} aria-label={title}>
      <style>{styles}</style>
      <header className="fc-header">
        <div className="fc-heading">
          <span className="fc-emblem">
            <Flame size={17} strokeWidth={1.8} color="var(--accent)" aria-hidden="true" />
          </span>
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        </div>
        <label className="fc-range">
          <span className="fc-sr-only">Visible period</span>
          <select
            value={weeks}
            onChange={(e) => {
              setWeeks(Number(e.target.value) as 4 | 12);
              setManualRange(true);
              setHover(null);
            }}
          >
            <option value={4}>4 weeks</option>
            <option value={12}>12 weeks</option>
          </select>
          <ChevronDown size={12} aria-hidden="true" />
        </label>
      </header>

      <div className="fc-stats">
        <div>
          <span>Total burn</span>
          <strong>
            {total.toLocaleString('en-IN')}
            <em> {unitLabel}</em>
          </strong>
          <small>across {weeks} weeks</small>
        </div>
        <div>
          <span>Daily average</span>
          <strong>
            {Math.round(total / Math.max(1, available.length)).toLocaleString('en-IN')}
            <em> {unitLabel}</em>
          </strong>
          <small>per calendar day</small>
        </div>
        <div>
          <span>Best streak</span>
          <strong>
            {bestStreak}
            <em> days</em>
          </strong>
          <small>consecutive active</small>
        </div>
      </div>

      <div className="fc-plot-header">
        <span>
          <CalendarDays size={12} aria-hidden="true" />
          {shortDate(available[0].day.date)} — {shortDate(lastDate)}
        </span>
        <span>Select a day</span>
      </div>

      <div ref={plotRef} className="fc-plot">
        <svg
          className="fc-chart"
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          aria-labelledby={`${id}-title ${id}-desc`}
          onPointerLeave={() => setHover(null)}
        >
          <title id={`${id}-title`}>2D workout consistency heatmap</title>
          <desc id={`${id}-desc`}>
            {available.length} days from {shortDate(available[0].day.date)} to {shortDate(lastDate)}.
          </desc>
          {blocks.map((block) => {
            const x = flatX + block.column * cell;
            const y = flatY + block.row * cell;
            const size = Math.max(4, cell - gap);
            const isSelected = block.day.date === active.day.date;
            const isHovered = block.day.date === hover?.date;
            return (
              <g
                key={block.day.date}
                data-level={level(block.value)}
                className={`fc-block${isSelected ? ' fc-selected' : ''}${isHovered ? ' fc-hovered' : ''}`}
                opacity={block.future ? 0.2 : 1}
                onClick={() => !block.future && selectDay(block.day)}
                onPointerEnter={(e) => {
                  if (!block.future && e.pointerType !== 'touch') {
                    setHover({ date: block.day.date, ...pointerPosition(e) });
                  }
                }}
                onPointerMove={(e) => {
                  if (!block.future && e.pointerType !== 'touch') {
                    setHover({ date: block.day.date, ...pointerPosition(e) });
                  }
                }}
              >
                <rect x={x} y={y} width={size} height={size} rx={4} className="fc-face" />
                {isSelected && (
                  <rect
                    x={x}
                    y={y}
                    width={size}
                    height={size}
                    rx={4}
                    fill="none"
                    stroke="var(--fc-ink)"
                    strokeWidth={1.8}
                  />
                )}
              </g>
            );
          })}
          <g className="fc-axis" aria-hidden="true">
            {[
              [0, 'Mon'],
              [2, 'Wed'],
              [4, 'Fri'],
            ].map(([row, label]) => (
              <text
                key={label}
                x={flatX - 8}
                y={flatY + Number(row) * cell + (cell - gap) * 0.65}
                textAnchor="end"
              >
                {label}
              </text>
            ))}
            {Array.from({ length: weeks }, (_, col) =>
              col % (weeks === 12 ? 4 : 2) === 0 ? (
                <text key={col} x={flatX + col * cell} y={flatY - 9}>
                  {shortDate(blocks[col * 7].day.date)}
                </text>
              ) : null
            )}
          </g>
        </svg>

        {hover && hovered && (
          <div className="fc-tooltip" style={{ left: hover.x, top: hover.y }} role="tooltip">
            <span>{dateLabel(hover.date)}</span>
            <strong>
              {hovered.value.toLocaleString('en-IN')} <small>{unitLabel}</small>
            </strong>
          </div>
        )}
      </div>

      <div className="fc-legend">
        <span>One day. One square.</span>
        <div>
          <span>0</span>
          {[0, 1, 2, 3, 4].map((v) => (
            <i key={v} data-level={v} aria-hidden="true" />
          ))}
          <span>450+</span>
        </div>
      </div>

      <div className="fc-day-row">
        <div className="fc-day-identity">
          <span className="fc-day-icon">
            <Clock3 size={15} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div aria-live="polite" aria-atomic="true">
            <strong>{dateLabel(active.day.date)}</strong>
            <span>
              {active.value.toLocaleString('en-IN')} {unitLabel}
              <span className="fc-middle-dot">·</span>
              {active.day.sessions.length} {active.day.sessions.length === 1 ? 'exercise' : 'exercises'}
            </span>
          </div>
        </div>
        <div className="fc-day-nav">
          <label className="fc-date-picker">
            <span className="fc-sr-only">Select workout day</span>
            <input
              type="date"
              value={active.day.date}
              min={available[0].day.date}
              max={lastDate}
              onChange={(e) => {
                const day = available.find((b) => b.day.date === e.target.value);
                if (day) selectDay(day.day);
              }}
            />
          </label>
          <button
            type="button"
            aria-label="Previous day"
            disabled={activeIndex === 0}
            onClick={() => moveDay(-1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next day"
            disabled={activeIndex === available.length - 1}
            onClick={() => moveDay(1)}
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <details className="fc-sessions">
        <summary>
          <span>Session breakdown</span>
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <div className="fc-session-list">
          {active.day.sessions.length ? (
            active.day.sessions.map((s) => (
              <div className="fc-session" key={s.id}>
                <span className="fc-session-marker" aria-hidden="true" />
                <div>
                  <strong>{s.title}</strong>
                  {s.startedAt && <span>{s.startedAt}</span>}
                </div>
                <span>
                  {Math.max(0, s.value).toLocaleString('en-IN')} {unitLabel}
                </span>
              </div>
            ))
          ) : (
            <p className="fc-empty">Rest day. No exercises logged.</p>
          )}
        </div>
      </details>
    </section>
  );
}

export default FocusCity;

const styles = `
.focus-city{--fc-surface:var(--bg-elevated,#fff);--fc-ink:var(--text-primary,#171717);--fc-muted:var(--text-secondary,#686868);--fc-border:var(--border-subtle,#e8e8e8);--fc-hover:var(--bg-surface,#f5f5f5);--fc-subtle:var(--bg-surface,#fafafa);--fc-empty:#e5eae7;--fc-g1:#d0ead9;--fc-g2:#99d4b0;--fc-g3:#58b781;--fc-g4:#25935a;color:var(--fc-ink);background:var(--fc-surface);border:1px solid var(--fc-border);border-radius:14px;width:100%;overflow:hidden;font-size:13px;line-height:1.5;text-align:left;box-sizing:border-box}
.focus-city[data-theme=dark]{--fc-empty:#232926;--fc-g1:#245239;--fc-g2:#367852;--fc-g3:#4ca871;--fc-g4:#79d49d}
.focus-city *,.focus-city *::before,.focus-city *::after{box-sizing:border-box}
.focus-city button,.focus-city select,.focus-city input{font:inherit;color:inherit}
.focus-city button{transition:background .16s ease,color .16s ease,transform .16s ease;cursor:pointer}
.focus-city button:disabled{opacity:.3;cursor:default}
.fc-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.fc-header{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 20px 0}
.fc-heading{display:flex;gap:11px;align-items:center;min-width:0}
.fc-emblem{width:34px;height:34px;border:1px solid var(--fc-border);border-radius:9px;display:grid;place-items:center;background:var(--fc-subtle);flex:none}
.fc-heading h2{font-size:15px;font-weight:700;letter-spacing:-.2px;line-height:1.25;margin:0}
.fc-heading p{font-size:12px;line-height:1.35;color:var(--fc-muted);margin:2px 0 0}
.fc-range{display:flex;position:relative;align-items:center;flex:none}
.fc-range select{appearance:none;background:var(--fc-surface);border:1px solid var(--fc-border);border-radius:7px;height:32px;padding:0 27px 0 10px;font-size:12px;cursor:pointer}
.fc-range>svg{position:absolute;right:9px;pointer-events:none;color:var(--fc-muted)}
.fc-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:20px 20px 16px}
.fc-stats>div{display:flex;flex-direction:column}
.fc-stats>div+div{padding-left:16px;border-left:1px solid var(--fc-border)}
.fc-stats span{color:var(--fc-muted);font-size:11px}
.fc-stats strong{display:block;font-size:20px;line-height:1.3;font-weight:700;letter-spacing:-.5px;margin:2px 0 1px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fc-stats em{font-size:12px;font-weight:500;font-style:normal;color:var(--fc-muted)}
.fc-stats small{font-size:11px;color:var(--fc-muted)}
.fc-plot-header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 20px;color:var(--fc-muted);font-size:11px;min-height:22px}
.fc-plot-header>span{display:flex;align-items:center;gap:6px}
.fc-plot{position:relative;margin:0 8px}
.fc-chart{display:block;overflow:visible;user-select:none}
.fc-block{--fc-top:var(--fc-empty);cursor:pointer}
.fc-block[data-level="1"]{--fc-top:var(--fc-g1)}
.fc-block[data-level="2"]{--fc-top:var(--fc-g2)}
.fc-block[data-level="3"]{--fc-top:var(--fc-g3)}
.fc-block[data-level="4"]{--fc-top:var(--fc-g4)}
.fc-face{fill:var(--fc-top);transition:filter .14s ease}
.fc-hovered .fc-face{filter:brightness(1.1)}
.fc-axis text{fill:var(--fc-muted);font-size:10px;font-family:inherit}
.fc-tooltip{position:absolute;min-width:140px;z-index:3;pointer-events:none;border:1px solid var(--fc-border);border-radius:8px;padding:7px 10px;background:var(--fc-surface);box-shadow:0 6px 18px rgba(0,0,0,.16);display:flex;flex-direction:column;gap:2px;font-size:11px}
.fc-tooltip>span{color:var(--fc-muted)}
.fc-tooltip>strong{font-size:13px;font-weight:700}
.fc-tooltip small{font-size:11px;color:var(--fc-muted);font-weight:400}
.fc-legend{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 20px 14px;font-size:11px;color:var(--fc-muted)}
.fc-legend>div{display:flex;align-items:center;gap:4px}
.fc-legend i{width:10px;height:10px;border-radius:2px;background:var(--fc-empty)}
.fc-legend i[data-level="1"]{background:var(--fc-g1)}
.fc-legend i[data-level="2"]{background:var(--fc-g2)}
.fc-legend i[data-level="3"]{background:var(--fc-g3)}
.fc-legend i[data-level="4"]{background:var(--fc-g4)}
.fc-day-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-top:1px solid var(--fc-border);background:var(--fc-subtle);flex-wrap:wrap}
.fc-day-identity{display:flex;align-items:center;gap:10px;min-width:0}
.fc-day-icon{display:grid;place-items:center;width:32px;height:32px;flex:none;border:1px solid var(--fc-border);background:var(--fc-surface);border-radius:8px;color:var(--fc-muted)}
.fc-day-identity strong{display:block;font-weight:700;font-size:12px}
.fc-day-identity div>span{display:block;color:var(--fc-muted);font-size:11px;font-variant-numeric:tabular-nums}
.fc-middle-dot{padding:0 6px}
.fc-day-nav{display:flex;gap:5px;align-items:center;margin-left:auto}
.fc-day-nav button{width:32px;height:32px;display:grid;place-items:center;background:var(--fc-surface);border:1px solid var(--fc-border);border-radius:6px;padding:0}
.fc-day-nav button:hover:not(:disabled){background:var(--fc-hover)}
.fc-date-picker input{width:128px;max-width:100%;font-size:11px;border:1px solid var(--fc-border);border-radius:6px;height:32px;padding:0 6px;background:var(--fc-surface);font-variant-numeric:tabular-nums}
.fc-sessions{border-top:1px solid var(--fc-border)}
.fc-sessions summary{list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:40px;padding:0 20px;color:var(--fc-muted);font-size:12px;cursor:pointer}
.fc-sessions summary::-webkit-details-marker{display:none}
.fc-sessions summary:hover{background:var(--fc-hover);color:var(--fc-ink)}
.fc-sessions summary>svg{transition:transform .2s ease}
.fc-sessions[open] summary>svg{transform:rotate(180deg)}
.fc-session-list{padding:0 20px 12px}
.fc-session{display:flex;align-items:center;gap:9px;min-height:40px}
.fc-session+.fc-session{border-top:1px solid var(--fc-border)}
.fc-session-marker{width:6px;height:6px;background:var(--fc-g3);border-radius:50%;flex:none}
.fc-session>div{flex:1;min-width:0}
.fc-session strong{display:block;font-size:12px;font-weight:600;overflow-wrap:anywhere}
.fc-session>div>span{display:block;color:var(--fc-muted);font-size:11px}
.fc-session>span:last-child{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.fc-empty{color:var(--fc-muted);font-size:12px;margin:4px 0}
@media(max-width:480px){.fc-stats strong{font-size:17px}.fc-stats>div+div{padding-left:10px}.fc-header{padding:16px 14px 0}.fc-stats{margin:16px 14px 14px}.fc-plot-header,.fc-legend{margin-inline:14px}.fc-day-row,.fc-sessions summary,.fc-session-list{padding-inline:14px}}
`;
