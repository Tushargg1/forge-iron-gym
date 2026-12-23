import { useEffect, useState } from 'react';
import { Check, SlidersHorizontal, Target, X } from 'lucide-react';
import { apiFetch } from '../api';

interface MonthlyGoalMeterProps {
  completedSessions: number;
  initialTarget: number;
  onTargetSaved?: (nextTarget: number) => void;
}

const QUICK_TARGETS = [12, 16, 20, 24, 28];

/**
 * React Bits-style Context Meter micro-interaction adapted for Monthly Gym Goal tracking.
 * Features an animated radial meter, segmented progress ticks, status badge, and inline target editor.
 */
export default function MonthlyGoalMeter({
  completedSessions,
  initialTarget,
  onTargetSaved,
}: MonthlyGoalMeterProps) {
  const [target, setTarget] = useState(initialTarget || 20);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(initialTarget || 20));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialTarget && initialTarget > 0) {
      setTarget(initialTarget);
      setDraft(String(initialTarget));
    }
  }, [initialTarget]);

  const safeTarget = Math.max(1, target);
  const rawPct = Math.round((completedSessions / safeTarget) * 100);
  const pct = Math.min(100, rawPct);
  const remaining = Math.max(0, safeTarget - completedSessions);

  const meterColor =
    pct >= 100
      ? 'var(--status-ok)'
      : pct >= 70
      ? '#22c55e'
      : pct >= 40
      ? 'var(--accent)'
      : '#f59e0b';

  const statusLabel =
    pct >= 100
      ? 'Goal Hit!'
      : pct >= 70
      ? 'Strong Pace'
      : pct >= 40
      ? 'On Track'
      : 'Getting Started';

  // Ring geometry
  const size = 68;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  // Segmented context meter bar (20 visual ticks)
  const segments = 20;
  const filledSegments = Math.round((pct / 100) * segments);

  async function saveTarget(nextVal: number) {
    const clean = Math.min(31, Math.max(1, Math.round(nextVal)));
    const prev = target;
    setError('');
    setTarget(clean);
    setDraft(String(clean));
    setSaving(true);
    try {
      await apiFetch('/member/profile', {
        method: 'PATCH',
        body: JSON.stringify({ monthlyGoalSessions: clean }),
      });
      onTargetSaved?.(clean);
      setEditing(false);
    } catch (err: any) {
      setTarget(prev);
      setDraft(String(prev));
      setError(err?.message || 'Could not save target. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="panel"
      style={{
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          {/* Animated Radial Context Ring */}
          <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="var(--bg-surface-hover)"
                strokeWidth={stroke}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={meterColor}
                strokeWidth={stroke}
                strokeDasharray={circ}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease' }}
              />
            </svg>
            <div
              className="mono tabular"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                fontSize: '0.92rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
              }}
            >
              {pct}%
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '1rem' }}>
                <Target size={15} color={meterColor} />
                Monthly Goal Meter
              </span>
              <span
                className="badge"
                style={{
                  backgroundColor: pct >= 100 ? 'var(--status-ok-soft)' : 'var(--bg-surface)',
                  color: meterColor,
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.68rem',
                  padding: '2px 7px',
                }}
              >
                {statusLabel}
              </span>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 3 }}>
              <span className="mono tabular" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {completedSessions} / {safeTarget}
              </span>{' '}
              sessions this month ·{' '}
              {remaining > 0 ? `${remaining} left to hit target` : 'Target smashed!'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing((v) => !v);
            setError('');
          }}
          className="btn btn-secondary btn-sm"
          style={{ flexShrink: 0, padding: '0 11px', gap: 5 }}
          aria-expanded={editing}
        >
          {editing ? <X size={14} /> : <SlidersHorizontal size={14} />}
          <span>{editing ? 'Close' : 'Set Target'}</span>
        </button>
      </div>

      {/* Segmented Context Meter Bar */}
      <div
        aria-hidden="true"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))`,
          gap: 3,
          height: 8,
        }}
      >
        {Array.from({ length: segments }).map((_, i) => {
          const filled = i < filledSegments;
          return (
            <span
              key={i}
              style={{
                borderRadius: 3,
                backgroundColor: filled ? meterColor : 'var(--bg-surface-hover)',
                opacity: filled ? 0.85 + (i / segments) * 0.15 : 1,
                transition: `background-color 240ms ease ${i * 12}ms, opacity 240ms ease`,
              }}
            />
          );
        })}
      </div>

      {editing && (
        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Quick Monthly Session Targets
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {QUICK_TARGETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={saving}
                  onClick={() => saveTarget(q)}
                  className={`btn btn-sm ${target === q ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ minHeight: 30, padding: '0 10px', fontSize: '0.78rem' }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTarget(Number(draft));
            }}
            style={{ display: 'flex', gap: 8, alignItems: 'center' }}
          >
            <input
              type="number"
              className="input"
              min={1}
              max={31}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Custom monthly session target"
              style={{ maxWidth: 110, minHeight: 36 }}
            />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', flex: 1 }}>
              sessions / month (1–31)
            </span>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              <Check size={14} />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </form>

          {error && (
            <div style={{ fontSize: '0.8rem', color: 'var(--status-danger)', fontWeight: 600 }}>
              {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
