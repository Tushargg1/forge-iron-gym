import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../api';
import ExerciseVisual, { getExerciseGuide } from './ExerciseVisual';
import BrandLoader from './BrandLoader';
import AnimatedSelect from './official/AnimatedSelect';
import FocusCity, { type FocusDay } from './official/FocusCity';

const PLAN_OPTIONS = [
  { value: 'Push Pull Legs', label: 'Push Pull Legs', subtitle: '6-day hypertrophy split' },
  { value: 'Upper / Lower', label: 'Upper / Lower', subtitle: '4-day balanced strength' },
  { value: 'Full Body', label: 'Full Body', subtitle: '3-day compound focus' },
  { value: 'Bro Split (5-Day)', label: 'Bro Split (5-Day)', subtitle: '1 muscle group per day' },
  { value: 'Custom', label: 'Custom', subtitle: 'Build your own routine' },
];

const BODY_PART_OPTIONS = [
  { label: 'Chest', muscles: ['Chest'] },
  { label: 'Back', muscles: ['Back', 'Rear Delts'] },
  { label: 'Shoulders', muscles: ['Shoulders', 'Rear Delts'] },
  { label: 'Biceps', muscles: ['Biceps'] },
  { label: 'Triceps', muscles: ['Triceps'] },
  { label: 'Legs', muscles: ['Quads', 'Hamstrings', 'Calves'] },
  { label: 'Core', muscles: ['Core'] },
  { label: 'Cardio', muscles: ['Cardio', 'Full Body', 'Conditioning'] },
  { label: 'Rest & Recovery', muscles: ['Mobility'] },
] as const;

const GOAL_OPTIONS = [
  'Strength & Hypertrophy',
  'Fat Loss & Conditioning',
  'Powerlifting & Strength',
  'Endurance & Mobility',
  'General Fitness',
];

function getTodayWeekday(): string {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[new Date().getDay()];
}

export default function WorkoutPlanner({
  initialData,
  onDataUpdate,
  mode = 'today',
  streaks,
}: {
  initialData?: any;
  onDataUpdate?: (next: any) => void;
  mode?: 'today' | 'history' | 'biometrics';
  streaks?: any;
}) {
  const [data, setData] = useState<any>(initialData || null);
  const selectedDay = getTodayWeekday();
  const [loading, setLoading] = useState(!initialData);
  const [savingBio, setSavingBio] = useState(false);
  const [previewEx, setPreviewEx] = useState<any>(null);
  const [chartRange, setChartRange] = useState<'weekly' | 'monthly' | 'overall'>('weekly');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [bioForm, setBioForm] = useState({
    age: initialData?.biometrics?.age ?? 26,
    heightCm: initialData?.biometrics?.heightCm ?? 176,
    heightFixed: initialData?.biometrics?.heightFixed ?? false,
    weightKg: initialData?.biometrics?.weightKg ?? 74,
    daysPerWeek: initialData?.biometrics?.daysPerWeek ?? 4,
    goal: initialData?.biometrics?.goal ?? 'Strength & Hypertrophy',
  });

  async function loadWorkout() {
    try {
      const res = await apiFetch('/member/workout');
      setData(res);
      onDataUpdate?.(res);
      setBioForm({
        age: res.biometrics.age,
        heightCm: res.biometrics.heightCm,
        heightFixed: res.biometrics.heightFixed,
        weightKg: res.biometrics.weightKg,
        daysPerWeek: res.biometrics.daysPerWeek,
        goal: res.biometrics.goal,
      });
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialData) {
      loadWorkout();
    }
  }, []);

  async function handleSaveBiometrics(e: React.FormEvent) {
    e.preventDefault();
    setSavingBio(true);
    setMsg(null);
    try {
      await apiFetch('/member/biometrics', {
        method: 'PATCH',
        body: JSON.stringify(bioForm),
      });
      setMsg({ type: 'ok', text: 'Body metrics & goal saved. Recommendations updated!' });
      await loadWorkout();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setSavingBio(false);
    }
  }

  async function handleSelectPlan(planType: string) {
    if (!data) return;
    const prev = data;
    setMsg(null);
    const optimistic = { ...data, planType };
    setData(optimistic);
    onDataUpdate?.(optimistic);
    try {
      await apiFetch('/member/workout/plan', {
        method: 'POST',
        body: JSON.stringify({ planType }),
      });
      await loadWorkout();
      setMsg({ type: 'ok', text: `Switched weekly plan to ${planType}.` });
    } catch (err: any) {
      setData(prev);
      onDataUpdate?.(prev);
      setMsg({ type: 'err', text: `${err.message || 'Could not switch plan.'} Reverted — please try again.` });
    }
  }

  async function handleToggleExercise(ex: any) {
    if (!data) return;
    const prev = data;
    const wasDone = (data.todayCompletedIds || []).includes(ex.id);
    const deltaCal = wasDone ? -Number(ex.calories || 0) : Number(ex.calories || 0);
    const deltaCount = wasDone ? -1 : 1;

    const nextIds = wasDone
      ? (data.todayCompletedIds || []).filter((id: string) => id !== ex.id)
      : [...(data.todayCompletedIds || []), ex.id];

    const todayStr = new Date().toISOString().slice(0, 10);
    const nextLast7 = (data.progress?.last7Days || []).map((d: any) =>
      d.date === todayStr
        ? { ...d, calories: Math.max(0, d.calories + deltaCal), count: Math.max(0, d.count + deltaCount) }
        : d
    );

    const optimistic = {
      ...data,
      todayCompletedIds: nextIds,
      progress: {
        ...data.progress,
        todayCalories: Math.max(0, (data.progress?.todayCalories || 0) + deltaCal),
        todayCompletedCount: Math.max(0, (data.progress?.todayCompletedCount || 0) + deltaCount),
        weeklyCalories: Math.max(0, (data.progress?.weeklyCalories || 0) + deltaCal),
        monthlyCalories: Math.max(0, (data.progress?.monthlyCalories || 0) + deltaCal),
        monthlyExercisesDone: Math.max(0, (data.progress?.monthlyExercisesDone || 0) + deltaCount),
        last7Days: nextLast7,
      },
    };

    // Instant UI update
    setMsg(null);
    setData(optimistic);
    onDataUpdate?.(optimistic);

    try {
      await apiFetch('/member/workout/toggle-exercise', {
        method: 'POST',
        body: JSON.stringify({
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          durationMin: ex.durationMin,
          calories: ex.calories,
        }),
      });
      // Silent background sync without blocking UI
      loadWorkout().catch(() => {});
    } catch (err: any) {
      // Rollback on failure
      setData(prev);
      onDataUpdate?.(prev);
      setMsg({
        type: 'err',
        text: `${err.message || 'Could not save exercise.'} Reverted — please try again.`,
      });
    }
  }

  async function handleAddCustomExercise(ex: any) {
    if (!data) return;
    const prev = data;
    const updated = data.weeklySchedule.map((d: any) => {
      if (d.day !== selectedDay) return d;
      if (d.exercises.some((e: any) => e.id === ex.id)) return d;
      return { ...d, isRest: false, exercises: [...d.exercises, ex] };
    });
    const optimistic = { ...data, planType: 'Custom', weeklySchedule: updated };
    setMsg(null);
    setData(optimistic);
    onDataUpdate?.(optimistic);
    try {
      await apiFetch('/member/workout/plan', {
        method: 'POST',
        body: JSON.stringify({ planType: 'Custom', customSchedule: updated }),
      });
    } catch (err: any) {
      setData(prev);
      onDataUpdate?.(prev);
      setMsg({ type: 'err', text: `${err.message || 'Could not add exercise.'} Reverted — please try again.` });
    }
  }

  async function handleRemoveCustomExercise(exId: string) {
    if (!data) return;
    const prev = data;
    const updated = data.weeklySchedule.map((d: any) => {
      if (d.day !== selectedDay) return d;
      return { ...d, exercises: d.exercises.filter((e: any) => e.id !== exId) };
    });
    const optimistic = { ...data, planType: 'Custom', weeklySchedule: updated };
    setMsg(null);
    setData(optimistic);
    onDataUpdate?.(optimistic);
    try {
      await apiFetch('/member/workout/plan', {
        method: 'POST',
        body: JSON.stringify({ planType: 'Custom', customSchedule: updated }),
      });
    } catch (err: any) {
      setData(prev);
      onDataUpdate?.(prev);
      setMsg({ type: 'err', text: `${err.message || 'Could not remove exercise.'} Reverted — please try again.` });
    }
  }

  async function handleToggleCustomBodyPart(partLabel: string) {
    if (!data) return;
    const prev = data;
    const currentDay = data.weeklySchedule.find((d: any) => d.day === selectedDay);
    const currentParts: string[] = Array.isArray(currentDay?.bodyParts) ? currentDay.bodyParts : [];

    let nextParts: string[];
    if (partLabel === 'Rest & Recovery') {
      nextParts = ['Rest & Recovery'];
    } else {
      const withoutRest = currentParts.filter((p) => p !== 'Rest & Recovery');
      nextParts = withoutRest.includes(partLabel)
        ? withoutRest.filter((p) => p !== partLabel)
        : [...withoutRest, partLabel];
    }

    const selectedMuscles = new Set<string>();
    nextParts.forEach((p) => {
      const found = BODY_PART_OPTIONS.find((o) => o.label === p);
      found?.muscles.forEach((m) => selectedMuscles.add(m));
    });

    const autoExercises =
      nextParts.length === 0
        ? []
        : data.recommendedExercises.filter((ex: any) => selectedMuscles.has(ex.muscleGroup));

    const updated = data.weeklySchedule.map((d: any) => {
      if (d.day !== selectedDay) return d;
      return {
        ...d,
        bodyParts: nextParts,
        focus: nextParts.length > 0 ? nextParts.join(' & ') : 'Select Body Part',
        isRest: nextParts.includes('Rest & Recovery'),
        exercises: autoExercises,
      };
    });

    const optimistic = { ...data, planType: 'Custom', weeklySchedule: updated };
    setMsg(null);
    setData(optimistic);
    onDataUpdate?.(optimistic);

    try {
      await apiFetch('/member/workout/plan', {
        method: 'POST',
        body: JSON.stringify({ planType: 'Custom', customSchedule: updated }),
      });
    } catch (err: any) {
      setData(prev);
      onDataUpdate?.(prev);
      setMsg({ type: 'err', text: `${err.message || 'Could not update body part.'} Reverted — please try again.` });
    }
  }

  if (loading) {
    return (
      <BrandLoader
        label="Building Workout Plan"
        sublabel="Personalizing sets, reps, and calorie burn from your body metrics..."
      />
    );
  }

  if (!data) return null;

  const {
    activeMembership,
    inactiveRetentionDays,
    biometrics,
    planType,
    weeklySchedule,
    recommendedExercises,
    todayCompletedIds,
    progress,
  } = data;

  const dayObj = weeklySchedule.find((d: any) => d.day === selectedDay) || weeklySchedule[0];
  const completedSet = new Set<string>(todayCompletedIds || []);
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Inactive Membership Notice */}
      {!activeMembership && (
        <div
          role="alert"
          style={{
            padding: '14px 18px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--status-danger-soft)',
            border: '1px solid rgba(197, 48, 48, 0.35)',
            color: 'var(--status-danger)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <AlertTriangle size={20} />
          <div>
            <strong>Membership Inactive</strong> — Workout tracking is paused until renewed. Your
            saved progress is retained for <span className="mono">{inactiveRetentionDays}</span> days
            before automatic cleanup.
          </div>
        </div>
      )}

      {/* Monthly Weight / Height Reminder */}
      {(biometrics.weightReminderDue || biometrics.heightReminderDue) && (
        <div
          role="status"
          style={{
            padding: '14px 18px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--status-warn-soft)',
            border: '1px solid rgba(180, 116, 0, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Scale size={18} color="var(--status-warn)" />
            <span style={{ fontSize: '0.9rem' }}>
              {biometrics.weightReminderDue && (
                <strong>Monthly Weight Check-In Due: </strong>
              )}
              Update your current weight{' '}
              {biometrics.heightReminderDue ? 'and height (or mark height as fixed) ' : ''}
              below to keep calorie &amp; exercise targets accurate.
            </span>
          </div>
        </div>
      )}

      {msg && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: msg.type === 'ok' ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
            color: msg.type === 'ok' ? 'var(--status-ok)' : 'var(--status-danger)',
            fontSize: '0.875rem',
          }}
        >
          {msg.text}
        </div>
      )}

      {/* TODAY-ONLY KPIs */}
      {mode === 'today' && (
        <div className="kpi-grid-3">
          <div className="panel kpi-card">
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Current Date</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 2 }}>
              {todayLabel}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Goal: {biometrics.goal}
            </div>
          </div>
          <div className="panel kpi-card">
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Today&apos;s Burnt Calories</div>
            <div className="mono tabular kpi-value" style={{ color: 'var(--accent)' }}>
              {progress.todayCalories} kcal
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {progress.todayCompletedCount} / {dayObj?.exercises?.length ?? 0} exercises done today
            </div>
          </div>
          <div className="panel kpi-card">
            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Body Mass Index</div>
            <div className="mono tabular kpi-value">
              {biometrics.bmi}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {biometrics.weightKg} kg · {biometrics.heightCm} cm
            </div>
          </div>
        </div>
      )}

      {/* BODY METRICS & SMART GOAL (PROFILE MODE) */}
      {mode === 'biometrics' && (
        <form onSubmit={handleSaveBiometrics} className="panel" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} color="var(--accent)" />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Body Metrics &amp; Smart Goal</h2>
          </div>

          <div className="bio-grid-3">
            <label className="field">
              <span className="field-label">Age</span>
              <input
                className="input"
                type="number"
                min={14}
                max={90}
                value={bioForm.age}
                onChange={(e) => setBioForm({ ...bioForm, age: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              <span className="field-label">Height (cm)</span>
              <input
                className="input"
                type="number"
                min={100}
                max={230}
                disabled={bioForm.heightFixed}
                value={bioForm.heightCm}
                onChange={(e) => setBioForm({ ...bioForm, heightCm: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              <span className="field-label">Weight (kg)</span>
              <input
                className="input"
                type="number"
                step="0.1"
                min={30}
                max={220}
                value={bioForm.weightKg}
                onChange={(e) => setBioForm({ ...bioForm, weightKg: Number(e.target.value) })}
              />
            </label>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={bioForm.heightFixed}
              onChange={(e) => setBioForm({ ...bioForm, heightFixed: e.target.checked })}
            />
            Mark height as fixed (stop height update reminders)
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label className="field">
              <span className="field-label">Workout Days / Week</span>
              <select
                className="select"
                value={bioForm.daysPerWeek}
                onChange={(e) => setBioForm({ ...bioForm, daysPerWeek: Number(e.target.value) })}
              >
                <option value={3}>3 days / week</option>
                <option value={4}>4 days / week</option>
                <option value={5}>5 days / week</option>
                <option value={6}>6 days / week</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">End Goal</span>
              <select
                className="select"
                value={bioForm.goal}
                onChange={(e) => setBioForm({ ...bioForm, goal: e.target.value })}
              >
                {GOAL_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </label>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={savingBio}>
            {savingBio ? 'Updating...' : 'Save Metrics & Refresh Recommendations'}
          </button>
        </form>
      )}

      {/* HISTORY & PROGRESS KPIs + CHARTS */}
      {mode === 'history' && (
        <>
          <div className="kpi-grid">
            <div className="panel" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Weekly Progress (7d)</div>
              <div className="mono tabular" style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--accent)', marginTop: 4 }}>
                {progress.weeklyCalories.toLocaleString('en-IN')} kcal
              </div>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Monthly Progress (30d)</div>
              <div className="mono tabular" style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--status-ok)', marginTop: 4 }}>
                {progress.monthlyCalories.toLocaleString('en-IN')} kcal
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {progress.monthlyExercisesDone} exercises logged
              </div>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Overall Check-Ins</div>
              <div className="mono tabular" style={{ fontSize: '1.85rem', fontWeight: 700, marginTop: 4 }}>
                {streaks?.totalCheckIns ?? 0}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Best streak: {streaks?.longestStreak ?? 0} days
              </div>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>Body Mass Index</div>
              <div className="mono tabular" style={{ fontSize: '1.85rem', fontWeight: 700, marginTop: 4 }}>
                {biometrics.bmi}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {biometrics.weightKg} kg · {biometrics.heightCm} cm
              </div>
            </div>
          </div>

          <FocusCity
            days={
              (data?.dailyHistory && data.dailyHistory.length > 0
                ? data.dailyHistory
                : (progress.last7Days || []).map((d: any) => ({
                    date: d.date,
                    sessions:
                      Number(d.calories || 0) > 0
                        ? [
                            {
                              id: d.date,
                              title: `${Number(d.count || 0)} exercise${Number(d.count || 0) === 1 ? '' : 's'} completed`,
                              value: Number(d.calories || 0),
                            },
                          ]
                        : [],
                  }))) as FocusDay[]
            }
            title="Workout Consistency"
            description="2D daily heatmap · click any square to inspect burned calories & exercises."
          />

        {/* Calorie Burn (Weekly / Monthly / Overall) + Weight History */}
        {(() => {
          const chartItems =
            chartRange === 'weekly'
              ? (progress.last7Days || []).map((d: any) => ({
                  key: d.date,
                  label: d.date.slice(5),
                  calories: Number(d.calories || 0),
                  count: Number(d.count || 0),
                }))
              : chartRange === 'monthly'
              ? (progress.monthlyWeeks || []).map((w: any, idx: number) => ({
                  key: `${w.label}-${idx}`,
                  label: w.label,
                  calories: Number(w.calories || 0),
                  count: Number(w.count || 0),
                }))
              : (progress.overallMonths || []).map((m: any) => ({
                  key: m.label,
                  label: m.label,
                  calories: Number(m.calories || 0),
                  count: Number(m.count || 0),
                }));

          const rangeMax = Math.max(100, ...chartItems.map((x: any) => x.calories));
          const rangeTotal =
            chartRange === 'weekly'
              ? Number(progress.weeklyCalories ?? 0)
              : chartRange === 'monthly'
              ? Number(progress.monthlyCalories ?? 0)
              : Number(progress.overallCalories ?? progress.monthlyCalories ?? 0);
          const rangeCount =
            chartRange === 'weekly'
              ? (progress.last7Days || []).reduce((s: number, d: any) => s + Number(d.count || 0), 0)
              : chartRange === 'monthly'
              ? Number(progress.monthlyExercisesDone ?? 0)
              : Number(progress.overallExercisesDone ?? progress.monthlyExercisesDone ?? 0);
          const titleLabel =
            chartRange === 'weekly'
              ? 'Weekly Calorie Burn'
              : chartRange === 'monthly'
              ? 'Monthly Calorie Burn'
              : 'Overall Calorie Burn';

          return (
            <div className="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>{titleLabel}</h2>
                  <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    <span className="mono tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {rangeTotal.toLocaleString('en-IN')} kcal
                    </span>{' '}
                    · {rangeCount} exercises completed
                  </p>
                </div>

                <div
                  className="pill-group"
                  role="group"
                  aria-label="Calorie burn timeframe"
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
                >
                  {(
                    [
                      ['weekly', 'Weekly'],
                      ['monthly', 'Monthly'],
                      ['overall', 'Overall'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setChartRange(key)}
                      className={`btn btn-sm ${chartRange === key ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ padding: '0 10px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {chartItems.length === 0 ? (
                <div style={{ padding: '24px 0', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  No workout logs recorded for this period yet.
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${Math.max(1, chartItems.length)}, minmax(0, 1fr))`,
                    gap: 8,
                    alignItems: 'end',
                    height: 130,
                  }}
                >
                  {chartItems.map((d: any) => (
                    <div
                      key={d.key}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span className="mono tabular" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        {d.calories}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 38,
                          height: `${Math.max(8, (d.calories / rangeMax) * 100)}%`,
                          backgroundColor: 'var(--accent)',
                          borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                          transition: 'height 220ms ease',
                        }}
                      />
                      <span className="mono tabular" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {d.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <strong>Saved Weight History:</strong>{' '}
                {(biometrics.weightHistory || [])
                  .slice(-4)
                  .map((w: any) => `${w.date}: ${w.weightKg}kg`)
                  .join(' → ')}
              </div>
            </div>
          );
        })()}
        </>
      )}

      {/* Weekly Plan Selector & Daily Exercises (TODAY MODE) */}
      {mode === 'today' && (
      <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Weekly Workout Plan</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Tailored for {biometrics.age} yrs · {biometrics.heightCm} cm · {biometrics.weightKg} kg · {biometrics.goal}
            </p>
          </div>
          <div className="field" style={{ minWidth: 210, flex: '1 1 210px', maxWidth: 280 }}>
            <span className="field-label" style={{ fontSize: '0.75rem' }}>Selected Split</span>
            <AnimatedSelect
              value={planType}
              options={PLAN_OPTIONS}
              disabled={!activeMembership}
              onChange={(val) => handleSelectPlan(val)}
              ariaLabel="Select workout split"
            />
          </div>
        </div>

        {dayObj && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Dumbbell size={17} color="var(--accent)" />
                <strong style={{ fontSize: '1.05rem' }}>
                  {dayObj.day}: {dayObj.focus}
                </strong>
              </div>
              <span className="badge badge-accent mono tabular">
                <Flame size={13} />
                {dayObj.exercises.reduce((s: number, e: any) => s + Number(e.calories || 0), 0)} kcal target
              </span>
            </div>

            {planType === 'Custom' && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Choose Body Part(s) for {dayObj.day} (auto-suggests smart exercises):
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {BODY_PART_OPTIONS.map((opt) => {
                    const active = Array.isArray(dayObj.bodyParts) && dayObj.bodyParts.includes(opt.label);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        disabled={!activeMembership}
                        onClick={() => handleToggleCustomBodyPart(opt.label)}
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {dayObj.exercises.map((ex: any) => {
                const done = completedSet.has(ex.id);
                return (
                  <div
                    key={ex.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: done ? 'var(--status-ok-soft)' : 'var(--bg-surface)',
                      border: `1px solid ${done ? 'rgba(29, 122, 79, 0.35)' : 'var(--border-subtle)'}`,
                    }}
                  >
                    <div
                      onClick={() => setPreviewEx(ex)}
                      style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 220, cursor: 'pointer' }}
                      title="Click to see how to perform this exercise"
                    >
                      <ExerciseVisual exerciseId={ex.id} name={ex.name} size={64} />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.95rem' }}>{ex.name}</strong>
                          <span className="badge badge-neutral">{ex.muscleGroup}</span>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          <span className="mono tabular">{ex.sets} sets × {ex.reps}</span> ·{' '}
                          <span className="mono tabular">{ex.durationMin} min</span> ·{' '}
                          <span className="mono tabular" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                            ~{ex.calories} kcal
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {ex.recommendedReason} · <span style={{ color: 'var(--accent)' }}>Tap for form guide</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        disabled={!activeMembership}
                        onClick={() => handleToggleExercise(ex)}
                        className={`btn btn-sm ${done ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                        {done ? 'Done' : 'Mark Done'}
                      </button>
                      {planType === 'Custom' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomExercise(ex.id)}
                          className="btn btn-danger btn-sm"
                          aria-label={`Remove ${ex.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Smart Recommended Exercises Picker for Custom Plan */}
        {planType === 'Custom' && (
          <div style={{ paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>
                Recommended Exercises for {selectedDay} (Click to Add)
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {recommendedExercises.map((ex: any) => {
                const already = dayObj?.exercises.some((e: any) => e.id === ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    disabled={already || !activeMembership}
                    onClick={() => handleAddCustomExercise(ex)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Plus size={14} />
                    {ex.name} ({ex.calories} kcal)
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      )}

      {previewEx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewEx.name} Form Guide`}
          onClick={() => setPreviewEx(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div
            className="panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="badge badge-neutral">{previewEx.muscleGroup}</span>
              <button type="button" onClick={() => setPreviewEx(null)} className="btn btn-ghost btn-sm" aria-label="Close form guide">
                <X size={16} />
              </button>
            </div>
            <ExerciseVisual exerciseId={previewEx.id} name={previewEx.name} size={168} />
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{previewEx.name}</h3>
              <div className="mono tabular" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {previewEx.sets} sets × {previewEx.reps} · {previewEx.durationMin} min · ~{previewEx.calories} kcal
              </div>
            </div>
            <div
              style={{
                width: '100%',
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                textAlign: 'left',
              }}
            >
              <strong style={{ fontSize: '0.9rem' }}>How to Perform</strong>
              <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {getExerciseGuide(previewEx.id).steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div style={{ fontSize: '0.82rem', color: 'var(--accent)', paddingTop: 4, borderTop: '1px solid var(--border-subtle)' }}>
                <strong>Breathing:</strong> {getExerciseGuide(previewEx.id).breathing}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
