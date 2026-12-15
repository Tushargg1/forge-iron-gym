/**
 * Intelligent Workout Plan & Calorie Recommendation Engine
 * Tailors splits, exercises, sets/reps, and calorie estimates using:
 * age, heightCm, weightKg, goal, daysPerWeek, and planType.
 */

const EXERCISE_LIBRARY = [
  // Push
  { id: 'ex_bench', name: 'Barbell Bench Press', muscleGroup: 'Chest', category: 'Push', met: 6.0, defaultSets: 4, defaultReps: '8–10', durationMin: 14, impact: 'low' },
  { id: 'ex_incline_db', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', category: 'Push', met: 5.5, defaultSets: 3, defaultReps: '10–12', durationMin: 12, impact: 'low' },
  { id: 'ex_ohp', name: 'Overhead Barbell / DB Press', muscleGroup: 'Shoulders', category: 'Push', met: 5.5, defaultSets: 3, defaultReps: '8–10', durationMin: 11, impact: 'low' },
  { id: 'ex_lat_raise', name: 'Lateral Raises', muscleGroup: 'Shoulders', category: 'Push', met: 4.0, defaultSets: 3, defaultReps: '12–15', durationMin: 8, impact: 'low' },
  { id: 'ex_tricep_push', name: 'Cable Tricep Pushdowns', muscleGroup: 'Triceps', category: 'Push', met: 4.0, defaultSets: 3, defaultReps: '12–15', durationMin: 8, impact: 'low' },
  { id: 'ex_pushups', name: 'Tempo Push-Ups', muscleGroup: 'Chest', category: 'Push', met: 5.0, defaultSets: 3, defaultReps: '12–20', durationMin: 8, impact: 'low' },

  // Pull
  { id: 'ex_lat_pulldown', name: 'Lat Pulldown / Assisted Pull-Up', muscleGroup: 'Back', category: 'Pull', met: 5.5, defaultSets: 4, defaultReps: '8–12', durationMin: 12, impact: 'low' },
  { id: 'ex_barbell_row', name: 'Seated Cable / Barbell Row', muscleGroup: 'Back', category: 'Pull', met: 5.8, defaultSets: 4, defaultReps: '8–10', durationMin: 12, impact: 'low' },
  { id: 'ex_face_pull', name: 'Face Pulls', muscleGroup: 'Rear Delts', category: 'Pull', met: 3.8, defaultSets: 3, defaultReps: '15', durationMin: 8, impact: 'low' },
  { id: 'ex_bicep_curl', name: 'EZ-Bar / Dumbbell Bicep Curls', muscleGroup: 'Biceps', category: 'Pull', met: 4.0, defaultSets: 3, defaultReps: '10–12', durationMin: 8, impact: 'low' },
  { id: 'ex_hammer_curl', name: 'Hammer Curls', muscleGroup: 'Biceps', category: 'Pull', met: 4.0, defaultSets: 3, defaultReps: '12', durationMin: 8, impact: 'low' },

  // Legs
  { id: 'ex_squat', name: 'Barbell / Goblet Squat', muscleGroup: 'Quads', category: 'Legs', met: 6.5, defaultSets: 4, defaultReps: '6–10', durationMin: 15, impact: 'moderate' },
  { id: 'ex_leg_press', name: 'Leg Press', muscleGroup: 'Quads', category: 'Legs', met: 5.5, defaultSets: 4, defaultReps: '10–12', durationMin: 12, impact: 'low' },
  { id: 'ex_rdl', name: 'Romanian Deadlift', muscleGroup: 'Hamstrings', category: 'Legs', met: 6.0, defaultSets: 3, defaultReps: '8–10', durationMin: 12, impact: 'low' },
  { id: 'ex_leg_curl', name: 'Seated Leg Curl', muscleGroup: 'Hamstrings', category: 'Legs', met: 4.2, defaultSets: 3, defaultReps: '12–15', durationMin: 9, impact: 'low' },
  { id: 'ex_calf_raise', name: 'Standing Calf Raises', muscleGroup: 'Calves', category: 'Legs', met: 3.8, defaultSets: 3, defaultReps: '15–20', durationMin: 7, impact: 'low' },

  // Conditioning / Core / Cardio
  { id: 'ex_incline_walk', name: 'Incline Treadmill Walk (10–12%)', muscleGroup: 'Cardio', category: 'Conditioning', met: 6.2, defaultSets: 1, defaultReps: '20 min', durationMin: 20, impact: 'low' },
  { id: 'ex_cycling', name: 'Stationary Bike Intervals', muscleGroup: 'Cardio', category: 'Conditioning', met: 7.5, defaultSets: 1, defaultReps: '18 min', durationMin: 18, impact: 'low' },
  { id: 'ex_rowing', name: 'Concept2 Rowing Ergometer', muscleGroup: 'Full Body', category: 'Conditioning', met: 8.0, defaultSets: 1, defaultReps: '15 min', durationMin: 15, impact: 'low' },
  { id: 'ex_hiit_sled', name: 'Sled Push & Kettlebell Swings', muscleGroup: 'Conditioning', category: 'Conditioning', met: 8.5, defaultSets: 4, defaultReps: '45s work', durationMin: 14, impact: 'high' },
  { id: 'ex_plank_core', name: 'Plank + Hanging Knee Raises', muscleGroup: 'Core', category: 'Core', met: 4.2, defaultSets: 3, defaultReps: '45s / 12', durationMin: 9, impact: 'low' },
  { id: 'ex_mobility', name: 'Thoracic & Hip Mobility Flow', muscleGroup: 'Mobility', category: 'Recovery', met: 2.8, defaultSets: 1, defaultReps: '15 min', durationMin: 15, impact: 'low' },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function computeBmi(weightKg = 72, heightCm = 172) {
  const hM = Math.max(1.2, Number(heightCm || 172) / 100);
  const w = Math.max(35, Number(weightKg || 72));
  return Number((w / (hM * hM)).toFixed(1));
}

function estimateCalories(exercise, weightKg = 72, goal = '') {
  const w = Math.max(40, Number(weightKg || 72));
  const goalBoost = String(goal).toLowerCase().includes('fat') ? 1.1 : 1.0;
  // kcal = MET * weight(kg) * (durationMin / 60)
  return Math.round(exercise.met * w * (exercise.durationMin / 60) * goalBoost);
}

function tailorExercise(ex, profile) {
  const { age = 26, weightKg = 72, heightCm = 172, goal = 'Strength & Hypertrophy' } = profile;
  const bmi = computeBmi(weightKg, heightCm);
  const g = String(goal).toLowerCase();

  let sets = ex.defaultSets;
  let reps = ex.defaultReps;
  let reason = `Matched to ${goal}`;

  if (g.includes('strength') || g.includes('power')) {
    if (ex.category !== 'Conditioning' && ex.category !== 'Recovery' && ex.category !== 'Core') {
      sets = Math.min(5, ex.defaultSets + 1);
      reps = '5–8';
      reason = 'Lower reps & higher sets for maximal strength';
    }
  } else if (g.includes('fat') || g.includes('recomp') || g.includes('loss')) {
    if (ex.category !== 'Conditioning') {
      reps = '12–15';
      reason = 'Higher density rep range to elevate calorie burn';
    } else {
      reason = 'High-efficiency aerobic / metabolic burn';
    }
  } else if (g.includes('endurance') || g.includes('mobility')) {
    reps = ex.category === 'Conditioning' ? ex.defaultReps : '12–15';
    reason = 'Supports stamina and joint longevity';
  }

  if (bmi >= 29 || age >= 48) {
    reason += ' (joint-safe pacing)';
  }

  return {
    id: ex.id,
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    category: ex.category,
    sets,
    reps,
    durationMin: ex.durationMin,
    calories: estimateCalories(ex, weightKg, goal),
    recommendedReason: reason,
  };
}

function getRecommendedExercises(profile) {
  const { age = 26, weightKg = 72, heightCm = 172, goal = '' } = profile;
  const bmi = computeBmi(weightKg, heightCm);
  const lowImpactOnly = bmi >= 29 || age >= 48;
  const g = String(goal).toLowerCase();

  return EXERCISE_LIBRARY
    .filter((ex) => !(lowImpactOnly && ex.impact === 'high'))
    .map((ex) => tailorExercise(ex, profile))
    .sort((a, b) => {
      if (g.includes('fat') || g.includes('cardio')) {
        return b.calories - a.calories;
      }
      return 0;
    });
}

function pick(ids, profile) {
  const recMap = new Map(getRecommendedExercises(profile).map((e) => [e.id, e]));
  const allMap = new Map(EXERCISE_LIBRARY.map((e) => [e.id, tailorExercise(e, profile)]));
  return ids
    .map((id) => recMap.get(id) || allMap.get(id))
    .filter(Boolean);
}

function generateWeeklyPlan(planType = 'Push Pull Legs', profile = {}) {
  const daysPerWeek = Math.min(6, Math.max(3, Number(profile.daysPerWeek || 4)));
  const g = String(profile.goal || '').toLowerCase();
  const bmi = computeBmi(profile.weightKg, profile.heightCm);
  const cardioId = bmi >= 29 || (profile.age || 26) >= 48 ? 'ex_incline_walk' : g.includes('fat') ? 'ex_cycling' : 'ex_incline_walk';

  const pushIds = ['ex_bench', 'ex_incline_db', 'ex_ohp', 'ex_lat_raise', 'ex_tricep_push'];
  const pullIds = ['ex_lat_pulldown', 'ex_barbell_row', 'ex_face_pull', 'ex_bicep_curl', 'ex_hammer_curl'];
  const legIds = ['ex_squat', 'ex_leg_press', 'ex_rdl', 'ex_leg_curl', 'ex_calf_raise', 'ex_plank_core'];
  const upperIds = ['ex_bench', 'ex_barbell_row', 'ex_ohp', 'ex_lat_pulldown', 'ex_bicep_curl', 'ex_tricep_push'];
  const lowerIds = ['ex_squat', 'ex_rdl', 'ex_leg_press', 'ex_leg_curl', 'ex_calf_raise', 'ex_plank_core'];
  const fullBodyIds = ['ex_squat', 'ex_bench', 'ex_barbell_row', 'ex_ohp', 'ex_plank_core', cardioId];

  if (g.includes('fat') || g.includes('conditioning')) {
    pushIds.push(cardioId);
    pullIds.push('ex_rowing');
  }

  let focusByDay = [];

  if (planType === 'Push Pull Legs') {
    const seq = [
      { focus: 'Push (Chest, Shoulders, Triceps)', ids: pushIds },
      { focus: 'Pull (Back, Rear Delts, Biceps)', ids: pullIds },
      { focus: 'Legs & Core', ids: legIds },
      { focus: 'Push Volume + Conditioning', ids: ['ex_incline_db', 'ex_ohp', 'ex_pushups', 'ex_tricep_push', cardioId] },
      { focus: 'Pull & Posterior Chain', ids: ['ex_lat_pulldown', 'ex_barbell_row', 'ex_rdl', 'ex_bicep_curl', 'ex_rowing'] },
      { focus: 'Legs & Athletic Conditioning', ids: ['ex_leg_press', 'ex_leg_curl', 'ex_calf_raise', 'ex_plank_core', cardioId] },
    ];
    focusByDay = DAYS.map((day, idx) =>
      idx < daysPerWeek
        ? { day, ...seq[idx % seq.length], isRest: false }
        : { day, focus: 'Active Recovery & Mobility', ids: ['ex_mobility'], isRest: true }
    );
  } else if (planType === 'Upper / Lower') {
    const seq = [
      { focus: 'Upper Body A', ids: upperIds },
      { focus: 'Lower Body A', ids: lowerIds },
      { focus: 'Active Recovery', ids: ['ex_mobility'], isRest: true },
      { focus: 'Upper Body B', ids: ['ex_incline_db', 'ex_lat_pulldown', 'ex_lat_raise', 'ex_face_pull', 'ex_hammer_curl', cardioId] },
      { focus: 'Lower Body B', ids: ['ex_rdl', 'ex_leg_press', 'ex_leg_curl', 'ex_calf_raise', 'ex_plank_core'] },
      { focus: 'Conditioning & Core', ids: ['ex_rowing', 'ex_cycling', 'ex_plank_core'], isRest: false },
      { focus: 'Rest & Mobility', ids: ['ex_mobility'], isRest: true },
    ];
    let activeCount = 0;
    focusByDay = DAYS.map((day, idx) => {
      const slot = seq[idx];
      if (!slot.isRest && activeCount < daysPerWeek) {
        activeCount += 1;
        return { day, ...slot, isRest: false };
      }
      return { day, focus: 'Active Recovery & Mobility', ids: ['ex_mobility'], isRest: true };
    });
  } else if (planType === 'Bro Split (5-Day)') {
    const seq = [
      { focus: 'Chest & Core', ids: ['ex_bench', 'ex_incline_db', 'ex_pushups', 'ex_plank_core', cardioId] },
      { focus: 'Back & Rear Delts', ids: ['ex_lat_pulldown', 'ex_barbell_row', 'ex_face_pull', 'ex_rowing'] },
      { focus: 'Legs', ids: legIds },
      { focus: 'Shoulders & Arms', ids: ['ex_ohp', 'ex_lat_raise', 'ex_bicep_curl', 'ex_tricep_push', 'ex_hammer_curl'] },
      { focus: 'Conditioning & Full Body', ids: ['ex_rdl', 'ex_cycling', 'ex_plank_core', cardioId] },
    ];
    focusByDay = DAYS.map((day, idx) =>
      idx < Math.min(5, daysPerWeek)
        ? { day, ...seq[idx], isRest: false }
        : { day, focus: 'Active Recovery & Mobility', ids: ['ex_mobility'], isRest: true }
    );
  } else {
    // Full Body or Custom starter
    const activeIndices = daysPerWeek === 3 ? [0, 2, 4] : daysPerWeek === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4, 5].slice(0, daysPerWeek);
    focusByDay = DAYS.map((day, idx) =>
      activeIndices.includes(idx)
        ? { day, focus: planType === 'Custom' ? `Custom Day ${activeIndices.indexOf(idx) + 1}` : 'Full Body Strength', ids: fullBodyIds, isRest: false }
        : { day, focus: 'Active Recovery & Mobility', ids: ['ex_mobility'], isRest: true }
    );
  }

  return focusByDay.map((d) => ({
    day: d.day,
    focus: d.focus,
    isRest: Boolean(d.isRest),
    exercises: pick(d.ids, profile),
  }));
}

module.exports = {
  EXERCISE_LIBRARY,
  computeBmi,
  estimateCalories,
  getRecommendedExercises,
  generateWeeklyPlan,
};
