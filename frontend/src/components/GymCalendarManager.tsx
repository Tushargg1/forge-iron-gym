import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Lock } from 'lucide-react';
import { apiFetch } from '../api';

export interface CalendarOverride {
  closed: boolean;
  openTime?: string;
  closeTime?: string;
  reason?: string;
}

interface GymCalendarManagerProps {
  overrides: Record<string, CalendarOverride>;
  onUpdated: (nextOverrides: Record<string, CalendarOverride>) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

function toYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function GymCalendarManager({
  overrides,
  onUpdated,
  onNotify,
}: GymCalendarManagerProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(
    toYmd(now.getFullYear(), now.getMonth(), now.getDate())
  );

  const currentOverride = overrides[selectedDate];
  const [closed, setClosed] = useState<boolean>(currentOverride?.closed || false);
  const [openTime, setOpenTime] = useState<string>(currentOverride?.openTime || '05:30');
  const [closeTime, setCloseTime] = useState<string>(currentOverride?.closeTime || '22:30');
  const [reason, setReason] = useState<string>(currentOverride?.reason || '');
  const [saving, setSaving] = useState(false);

  function selectDate(dateStr: string) {
    setSelectedDate(dateStr);
    const ov = overrides[dateStr];
    setClosed(Boolean(ov?.closed));
    setOpenTime(ov?.openTime || '05:30');
    setCloseTime(ov?.closeTime || '22:30');
    setReason(ov?.reason || '');
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  async function handleSaveDay(clear = false) {
    setSaving(true);
    try {
      const res = await apiFetch<{ calendarOverrides: Record<string, CalendarOverride> }>(
        '/admin/calendar-day',
        {
          method: 'PUT',
          body: JSON.stringify({
            date: selectedDate,
            closed,
            openTime,
            closeTime,
            reason,
            clear,
          }),
        }
      );
      onUpdated(res.calendarOverrides);
      if (clear) {
        setClosed(false);
        setOpenTime('05:30');
        setCloseTime('22:30');
        setReason('');
        onNotify('ok', `Reset ${selectedDate} to default gym hours.`);
      } else {
        onNotify(
          'ok',
          closed
            ? `Marked ${selectedDate} as CLOSED${reason ? ` (${reason})` : ''}.`
            : `Updated timing for ${selectedDate}: ${openTime} – ${closeTime}.`
        );
      }
    } catch (err: any) {
      onNotify('err', err.message);
    } finally {
      setSaving(false);
    }
  }

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const cells: Array<{ day: number | null; dateStr?: string }> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, dateStr: toYmd(viewYear, viewMonth, d) });
  }

  return (
    <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="stat-icon-chip">
          <CalendarIcon size={18} />
        </span>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            Gym Schedule Calendar &amp; Closures
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Click any date to set custom opening/closing timings or mark the gym closed (reason optional).
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* Calendar Grid */}
        <div
          style={{
            padding: 16,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button type="button" onClick={prevMonth} className="btn btn-secondary btn-sm" aria-label="Previous month">
              <ChevronLeft size={15} />
            </button>
            <strong style={{ fontSize: '1rem' }}>{monthLabel}</strong>
            <button type="button" onClick={nextMonth} className="btn btn-secondary btn-sm" aria-label="Next month">
              <ChevronRight size={15} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {cells.map((cell, idx) => {
              if (!cell.day || !cell.dateStr) {
                return <div key={`empty_${idx}`} />;
              }
              const ov = overrides[cell.dateStr];
              const isSelected = cell.dateStr === selectedDate;
              const isClosed = Boolean(ov?.closed);
              const isCustom = Boolean(ov && !ov.closed);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => selectDate(cell.dateStr!)}
                  style={{
                    minHeight: 42,
                    borderRadius: 'var(--radius-sm)',
                    border: isSelected
                      ? '2px solid var(--accent)'
                      : isClosed
                      ? '1px solid rgba(197, 48, 48, 0.45)'
                      : isCustom
                      ? '1px solid rgba(180, 116, 0, 0.45)'
                      : '1px solid var(--border-subtle)',
                    backgroundColor: isClosed
                      ? 'var(--status-danger-soft)'
                      : isCustom
                      ? 'var(--status-warn-soft)'
                      : 'var(--bg-elevated)',
                    color: isClosed ? 'var(--status-danger)' : 'var(--text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    padding: 4,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    fontWeight: isSelected ? 700 : 500,
                  }}
                  title={
                    ov
                      ? ov.closed
                        ? `Closed${ov.reason ? `: ${ov.reason}` : ''}`
                        : `Custom: ${ov.openTime}–${ov.closeTime}${ov.reason ? ` (${ov.reason})` : ''}`
                      : 'Default hours'
                  }
                >
                  <span>{cell.day}</span>
                  {(isClosed || isCustom) && (
                    <span style={{ fontSize: '0.62rem', lineHeight: 1 }}>
                      {isClosed ? 'Closed' : 'Custom'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Editor */}
        <div
          style={{
            padding: 18,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong className="mono tabular" style={{ fontSize: '1.05rem' }}>
              {selectedDate}
            </strong>
            {overrides[selectedDate] ? (
              <span className={`badge ${overrides[selectedDate].closed ? 'badge-danger' : 'badge-warn'}`}>
                {overrides[selectedDate].closed ? 'Marked Closed' : 'Custom Hours'}
              </span>
            ) : (
              <span className="badge badge-neutral">Default Hours</span>
            )}
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={closed}
              onChange={(e) => setClosed(e.target.checked)}
            />
            <Lock size={15} color={closed ? 'var(--status-danger)' : 'var(--text-muted)'} />
            Mark Gym as Closed on this date
          </label>

          {!closed && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label className="field">
                <span className="field-label">
                  <Clock size={13} style={{ verticalAlign: 'middle' }} /> Opening Time
                </span>
                <input
                  className="input"
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">
                  <Clock size={13} style={{ verticalAlign: 'middle' }} /> Closing Time
                </span>
                <input
                  className="input"
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                />
              </label>
            </div>
          )}

          <label className="field">
            <span className="field-label">Reason (optional)</span>
            <input
              className="input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={closed ? 'e.g. Public Holiday / Maintenance' : 'e.g. Special Event Timings'}
            />
          </label>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveDay(false)}
              className="btn btn-primary btn-sm"
            >
              {saving ? 'Saving...' : closed ? 'Save Closure' : 'Save Date Timing'}
            </button>
            {overrides[selectedDate] && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveDay(true)}
                className="btn btn-secondary btn-sm"
              >
                Reset to Default
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
