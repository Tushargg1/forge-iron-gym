import { useEffect, useState } from 'react';
import { Droplets, Plus, Trash2, Utensils } from 'lucide-react';
import { apiFetch } from '../api';
import BrandLoader from './BrandLoader';

const INDIAN_MEAL_PRESETS = [
  { name: 'Paneer Bhurji (150g) + 2 Roti', proteinG: 28, calories: 520 },
  { name: '4 Egg Whites + 2 Whole Eggs + Toast', proteinG: 26, calories: 360 },
  { name: 'Whey Protein Scoop (Water)', proteinG: 24, calories: 120 },
  { name: 'Grilled Chicken Breast (150g) + Rice', proteinG: 38, calories: 480 },
  { name: 'Dal Tadka + 1 Cup Rice + Curd', proteinG: 16, calories: 410 },
  { name: 'Masala Oats + 250ml Skim Milk', proteinG: 14, calories: 290 },
  { name: 'Roasted Chana + Peanut Bowl (50g)', proteinG: 13, calories: 240 },
];

export default function NutritionTrackerPanel() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mealName, setMealName] = useState('');
  const [proteinG, setProteinG] = useState(20);
  const [calories, setCalories] = useState(300);
  const [saving, setSaving] = useState(false);

  async function loadNutrition() {
    setError('');
    try {
      const res = await apiFetch('/member/nutrition');
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load diet & water tracker right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNutrition();
  }, []);

  async function handleAddMeal(name: string, p: number, c: number) {
    setSaving(true);
    setError('');
    try {
      await apiFetch('/member/nutrition/meal', {
        method: 'POST',
        body: JSON.stringify({ name, proteinG: p, calories: c }),
      });
      setMealName('');
      await loadNutrition();
    } catch (err: any) {
      setError(err?.message || 'Could not log meal. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMeal(mealId: string) {
    try {
      await apiFetch(`/member/nutrition/meal/${mealId}`, { method: 'DELETE' });
      await loadNutrition();
    } catch {
      // ignore
    }
  }

  async function handleWater(deltaMl: number) {
    if (!data) return;
    const prev = data;
    const nextWater = Math.max(0, Math.min(8000, (data.summary.waterMl || 0) + deltaMl));
    setData({
      ...data,
      summary: { ...data.summary, waterMl: nextWater },
    });
    try {
      await apiFetch('/member/nutrition/water', {
        method: 'POST',
        body: JSON.stringify({ deltaMl }),
      });
    } catch {
      setData(prev);
    }
  }

  if (loading) {
    return (
      <BrandLoader
        label="Loading Diet & Water Tracker"
        sublabel="Calculating protein and calorie targets..."
      />
    );
  }

  if (!data) {
    return (
      <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--status-danger)' }}>
          Could not load Diet &amp; Water Tracker
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {error || 'Please refresh or sign in again to continue tracking your meals and water intake.'}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setLoading(true);
            loadNutrition();
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const { targets, summary, log } = data;
  const proteinPct = Math.min(100, Math.round((summary.proteinConsumedG / Math.max(1, targets.proteinTargetG)) * 100));
  const calPct = Math.min(100, Math.round((summary.caloriesConsumed / Math.max(1, targets.calorieTarget)) * 100));
  const waterPct = Math.min(100, Math.round((summary.waterMl / Math.max(1, targets.waterTargetMl)) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Targets & Water Card */}
      <div className="kpi-grid-3-bottom">
        <div className="panel kpi-card">
          <div className="kpi-head">
            <span>Daily Protein</span>
            <span className="mono tabular" style={{ color: 'var(--accent)', fontWeight: 700 }}>{proteinPct}%</span>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            {summary.proteinConsumedG}g <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400 }}>/ {targets.proteinTargetG}g</span>
          </div>
          <div className="capacity-track"><div className="capacity-fill" style={{ width: `${proteinPct}%` }} /></div>
        </div>

        <div className="panel kpi-card">
          <div className="kpi-head">
            <span>Daily Calories</span>
            <span className="mono tabular" style={{ color: 'var(--status-ok)', fontWeight: 700 }}>{calPct}%</span>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            {summary.caloriesConsumed} <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400 }}>/ {targets.calorieTarget} kcal</span>
          </div>
          <div className="capacity-track"><div className="capacity-fill" style={{ width: `${calPct}%`, backgroundColor: 'var(--status-ok)' }} /></div>
        </div>

        <div className="panel kpi-card">
          <div className="kpi-head">
            <span>Water Intake</span>
            <span className="stat-icon-chip"><Droplets size={15} /></span>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.45rem' }}>
            {(summary.waterMl / 1000).toFixed(2)}L <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400 }}>/ {(targets.waterTargetMl / 1000).toFixed(1)}L</span>
          </div>
          <div className="capacity-track"><div className="capacity-fill" style={{ width: `${waterPct}%`, backgroundColor: '#3b82f6' }} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 4 }}>
            <button type="button" onClick={() => handleWater(250)} className="btn btn-secondary btn-sm" style={{ padding: '0 6px', whiteSpace: 'nowrap' }}>+250ml</button>
            <button type="button" onClick={() => handleWater(500)} className="btn btn-secondary btn-sm" style={{ padding: '0 6px', whiteSpace: 'nowrap' }}>+500ml</button>
            <button type="button" onClick={() => handleWater(-250)} className="btn btn-secondary btn-sm" style={{ padding: '0 6px', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>-250ml</button>
          </div>
        </div>
      </div>

      {/* Indian Meal Presets + Custom Logger */}
      <div className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Utensils size={17} color="var(--accent)" />
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Quick-Log Indian Meals</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {INDIAN_MEAL_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              disabled={saving}
              onClick={() => handleAddMeal(p.name, p.proteinG, p.calories)}
              className="btn btn-secondary"
              style={{
                width: '100%',
                minHeight: 44,
                height: 'auto',
                padding: '10px 12px',
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 auto' }}>
                <Plus size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
                <span style={{ lineHeight: 1.3 }}>{p.name}</span>
              </span>
              <span
                className="mono tabular"
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.72rem',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {p.proteinG}g P · {p.calories} kcal
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!mealName.trim()) return;
            handleAddMeal(mealName.trim(), proteinG, calories);
          }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
            gap: 10,
            alignItems: 'end',
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <label className="field">
            <span className="field-label">Custom Meal</span>
            <input
              className="input"
              required
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. Sprouts Salad + Curd"
            />
          </label>
          <label className="field">
            <span className="field-label">Protein (g)</span>
            <input
              className="input"
              type="number"
              min={0}
              value={proteinG}
              onChange={(e) => setProteinG(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span className="field-label">Calories</span>
            <input
              className="input"
              type="number"
              min={0}
              value={calories}
              onChange={(e) => setCalories(Number(e.target.value))}
            />
          </label>
          <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
            <Plus size={15} />
            Log Meal
          </button>
        </form>
      </div>

      {/* Today's Meals Table */}
      <div className="panel table-wrap">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Today&apos;s Food Log</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Meal</th>
              <th>Protein</th>
              <th>Calories</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {(log.meals || []).length === 0 ? (
              <tr>
                <td colSpan={5} style={{ color: 'var(--text-secondary)' }}>
                  No meals logged today yet. Tap a preset above to start.
                </td>
              </tr>
            ) : (
              log.meals.map((m: any) => (
                <tr key={m.id}>
                  <td className="mono tabular">{m.time}</td>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td className="mono tabular">{m.proteinG}g</td>
                  <td className="mono tabular">{m.calories} kcal</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDeleteMeal(m.id)}
                      className="btn btn-danger btn-sm"
                      aria-label="Remove meal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
