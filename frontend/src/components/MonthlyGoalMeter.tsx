import { useEffect, useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '../api';
import ContextMeter from './official/ContextMeter';

interface MonthlyGoalMeterProps {
  completedSessions: number;
  initialTarget: number;
  onTargetSaved?: (nextTarget: number) => void;
}

const QUICK_TARGETS = [12, 16, 20, 24, 28];

/**
 * Wraps the official React Bits ContextMeter micro-interaction
 * (https://www.reactbits.dev/c/micro/context-meter) for Monthly Gym Goal tracking.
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
  const workoutPart = Math.max(0, completedSessions);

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
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        width: '100%',
      }}
    >
      <ContextMeter
        title="Monthly Goal"
        limit={safeTarget}
        segments={Math.min(31, Math.max(16, safeTarget))}
        defaultOpen={false}
        width={360}
        radius={22}
        surfaceColor="var(--bg-elevated)"
        color="var(--text-primary)"
        items={[
          { label: 'Completed Sessions', tokens: workoutPart, color: '#ea0029' },
        ]}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        <span className="mono tabular">
          {workoutPart} / {safeTarget} sessions this month
        </span>
        <button
          type="button"
          onClick={() => {
            setEditing((v) => !v);
            setError('');
          }}
          className="btn btn-secondary btn-sm"
          style={{ minHeight: 28, padding: '0 10px', fontSize: '0.75rem', gap: 5 }}
          aria-expanded={editing}
        >
          {editing ? <X size={13} /> : <SlidersHorizontal size={13} />}
          <span>{editing ? 'Close' : 'Set Target'}</span>
        </button>
      </div>

      {editing && (
        <div
          className="panel"
          style={{
            width: '100%',
            maxWidth: 360,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Quick Targets
            </span>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {QUICK_TARGETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={saving}
                  onClick={() => saveTarget(q)}
                  className={`btn btn-sm ${target === q ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ minHeight: 28, padding: '0 9px', fontSize: '0.76rem' }}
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
              style={{ maxWidth: 96, minHeight: 34 }}
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', flex: 1 }}>
              sessions / mo
            </span>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              <Check size={14} />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </form>

          {error && (
            <div style={{ fontSize: '0.78rem', color: 'var(--status-danger)', fontWeight: 600 }}>
              {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
