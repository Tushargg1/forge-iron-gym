const express = require('express');
const bcrypt = require('bcryptjs');
const { loadDb, saveDb, id } = require('../db');
const { authenticate } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { computeStreaks, getFeeStatus, toDateStr, addDays } = require('../utils/streaks');
const { evaluateTrainerMetrics, enrichTrainerCards, parseShiftTiming } = require('../utils/trainerMetrics');
const { computeMemberBadges, getTrainerAwardedBadges, BADGE_CATALOG } = require('../utils/badges');
const {
  computeBmi,
  getRecommendedExercises,
  generateWeeklyPlan,
} = require('../utils/workoutEngine');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const userAttendance = db.attendance
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const dates = userAttendance.map((a) => a.date);
  const streaks = computeStreaks(dates, today);
  const feeInfo = getFeeStatus(user.feeDueDate, today);

  const reminders = db.reminders
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const bookedClasses = db.classes
    .filter((c) => c.enrolledUserIds.includes(user.id))
    .map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      trainer: c.trainer,
      dayOfWeek: c.dayOfWeek,
      date: c.date,
      startTime: c.startTime,
      endTime: c.endTime,
      location: c.location,
      capacity: c.capacity,
      enrolledCount: c.enrolledUserIds.length,
    }));

  const { passwordHash, ...safeUser } = user;
  const { checkInCode, ...publicSettings } = db.settings;
  const todayAttendance = userAttendance.find((a) => a.date === today) || null;

  const myTrainerRatings = {};
  (db.trainerRatings || [])
    .filter((r) => r.memberId === user.id)
    .forEach((r) => {
      myTrainerRatings[r.trainerId] = { rating: r.rating, comment: r.comment || '' };
    });

  return res.json({
    user: safeUser,
    streaks,
    feeInfo,
    todayAttendance,
    attendanceDates: dates,
    recentAttendance: userAttendance.slice(0, 14),
    reminders,
    bookedClasses,
    myTrainerRatings,
    badges: computeMemberBadges(user, db),
    settings: {
      ...publicSettings,
      trainers: enrichTrainerCards(db, today),
    },
  });
});

router.post('/trainer-ratings', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user || user.role !== 'member' || user.status !== 'active') {
    return res.status(403).json({
      error: 'Only active gym members can submit anonymous trainer scores.',
    });
  }

  const { trainerId, rating, comment = '' } = req.body || {};
  const numericRating = Number(rating);
  if (!trainerId || !Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Trainer and a rating from 1 to 5 are required.' });
  }

  const trainerExists = (db.settings.trainers || []).some((t) => t.id === trainerId);
  if (!trainerExists) {
    return res.status(404).json({ error: 'Trainer not found.' });
  }

  if (!Array.isArray(db.trainerRatings)) db.trainerRatings = [];
  const existing = db.trainerRatings.find(
    (r) => r.trainerId === trainerId && r.memberId === user.id
  );
  const nowIso = new Date().toISOString();
  const rounded = Math.round(numericRating);
  const cleanComment = String(comment).trim().slice(0, 240);

  if (existing) {
    existing.rating = rounded;
    existing.comment = cleanComment;
    existing.updatedAt = nowIso;
  } else {
    db.trainerRatings.push({
      id: id('trat'),
      trainerId,
      memberId: user.id,
      rating: rounded,
      comment: cleanComment,
      updatedAt: nowIso,
    });
  }

  saveDb(db);
  return res.json({
    trainers: enrichTrainerCards(db, today),
    myRating: { trainerId, rating: rounded, comment: cleanComment },
  });
});

function extractQrCode(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  try {
    if (val.startsWith('http://') || val.startsWith('https://')) {
      const u = new URL(val);
      return (u.searchParams.get('code') || '').trim().toUpperCase();
    }
  } catch {
    // ignore URL parse error
  }
  return val.toUpperCase();
}

function handleQrAttendanceScan(req, res, forcedAction = null) {
  const db = loadDb();
  const today = toDateStr(new Date());
  const { workoutType, note = '', qrCode = '', action = 'auto' } = req.body || {};
  const mode = forcedAction || String(action || 'auto').toLowerCase();

  const expectedCode = (db.settings.checkInCode || 'FORGE-IRON-CHECKIN').trim().toUpperCase();
  const scannedCode = extractQrCode(qrCode);
  if (!scannedCode || scannedCode !== expectedCode) {
    return res.status(400).json({
      error: 'Invalid or missing gym QR code. Please scan the QR code at the gym front desk.',
    });
  }

  const user = db.users.find((u) => u.id === req.user.id);
  const defaultFocus =
    user && (user.role === 'trainer' || user.role === 'worker')
      ? user.designation || (user.role === 'trainer' ? 'Coaching Shift' : 'Facility Shift')
      : 'Open Gym';

  const existing = db.attendance.find(
    (a) => a.userId === req.user.id && a.date === today
  );
  const nowIso = new Date().toISOString();

  if (!existing) {
    if (mode === 'checkout') {
      return res.status(400).json({
        error: 'You have not marked Entry yet today. Scan QR to mark Entry first.',
      });
    }
    const record = {
      id: id('att'),
      userId: req.user.id,
      date: today,
      checkInTime: nowIso,
      checkOutTime: null,
      durationMinutes: null,
      workoutType: String(workoutType || defaultFocus).trim(),
      note: String(note).trim(),
      markedBy: 'qr-scan',
      exitMarkedBy: null,
    };
    db.attendance.push(record);
    saveDb(db);

    const dates = db.attendance
      .filter((a) => a.userId === req.user.id)
      .map((a) => a.date);
    const streaks = computeStreaks(dates, today);
    return res.status(201).json({ action: 'checkin', record, streaks });
  }

  if (!existing.checkOutTime) {
    if (mode === 'checkin') {
      return res.status(409).json({
        error: 'Entry already marked today. Scan QR again when leaving to mark Exit.',
      });
    }
    const startMs = new Date(existing.checkInTime).getTime();
    const endMs = new Date(nowIso).getTime();
    existing.checkOutTime = nowIso;
    existing.durationMinutes = Math.max(1, Math.round((endMs - startMs) / 60000));
    existing.exitMarkedBy = 'qr-scan';
    if (note && !existing.note) existing.note = String(note).trim();
    saveDb(db);

    const dates = db.attendance
      .filter((a) => a.userId === req.user.id)
      .map((a) => a.date);
    const streaks = computeStreaks(dates, today);
    return res.json({ action: 'checkout', record: existing, streaks });
  }

  return res.status(409).json({
    error: 'Entry and Exit have both already been marked for today.',
  });
}

router.post('/checkin', (req, res) => handleQrAttendanceScan(req, res, null));
router.post('/checkout', (req, res) => handleQrAttendanceScan(req, res, 'checkout'));

router.get('/staff-overview', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!['trainer', 'worker', 'admin'].includes(user.role)) {
    return res.status(403).json({ error: 'Staff or trainer access required' });
  }

  const userAttendance = db.attendance
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const dates = userAttendance.map((a) => a.date);
  const streaks = computeStreaks(dates, today);
  const todayAttendance = userAttendance.find((a) => a.date === today) || null;

  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const todayFloorLog = db.attendance
    .filter((a) => a.date === today)
    .sort((a, b) => b.checkInTime.localeCompare(a.checkInTime))
    .map((a) => {
      const u = userMap.get(a.userId);
      return {
        id: a.id,
        userId: a.userId,
        name: u ? u.name : 'Unknown',
        role: u ? u.role : 'member',
        designation: u?.designation || '',
        checkInTime: a.checkInTime,
        checkOutTime: a.checkOutTime || null,
        durationMinutes: a.durationMinutes || null,
        workoutType: a.workoutType,
      };
    });

  const classes = db.classes.map((c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    trainer: c.trainer,
    dayOfWeek: c.dayOfWeek,
    date: c.date,
    startTime: c.startTime,
    endTime: c.endTime,
    location: c.location,
    capacity: c.capacity,
    enrolledCount: c.enrolledUserIds.length,
    isMyClass: c.trainer.toLowerCase().includes(user.name.split(' ')[0].toLowerCase()),
  }));

  const { passwordHash, ...safeUser } = user;
  const { checkInCode, ...publicSettings } = db.settings;
  const staffMetrics = evaluateTrainerMetrics(user, db.attendance, db.classes, today, db);
  const staffReminders = db.reminders
    .filter((r) => r.userId === user.id && !r.read)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const ptBookings = (db.ptBookings || [])
    .filter((b) => b.trainerId === user.id && b.status === 'confirmed' && b.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.slotTime.localeCompare(b.slotTime));

  const awardedBadges = user.role === 'trainer' ? getTrainerAwardedBadges(user.id, db) : [];
  const activeMembers =
    user.role === 'trainer'
      ? (db.users || [])
          .filter((u) => u.role === 'member' && u.status === 'active')
          .map((u) => ({
            id: u.id,
            name: u.name,
            membershipPlan: u.membershipPlan,
            goal: u.goal,
          }))
      : [];

  return res.json({
    user: safeUser,
    streaks,
    todayAttendance,
    recentAttendance: userAttendance.slice(0, 20),
    todayFloorLog,
    classes,
    ptBookings,
    trainerScore: staffMetrics.score,
    memberRating: staffMetrics.memberRating,
    timingAlerts: staffMetrics.alerts,
    adminAlerts: staffReminders,
    awardedBadges,
    badgeCatalog: BADGE_CATALOG,
    activeMembers,
    settings: publicSettings,
  });
});

router.get('/leaderboard', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());

  const board = db.users
    .filter((u) => u.role === 'member' && u.status === 'active')
    .map((u) => {
      const dates = db.attendance.filter((a) => a.userId === u.id).map((a) => a.date);
      const stats = computeStreaks(dates, today);
      return {
        id: u.id,
        name: u.name,
        avatarColor: u.avatarColor,
        membershipPlan: u.membershipPlan,
        goal: u.goal,
        badges: computeMemberBadges(u, db),
        ...stats,
      };
    })
    .sort(
      (a, b) =>
        b.currentStreak - a.currentStreak ||
        b.last30Days - a.last30Days ||
        b.totalCheckIns - a.totalCheckIns
    );

  return res.json({ leaderboard: board });
});

router.get('/classes', (req, res) => {
  const db = loadDb();
  const list = db.classes.map((c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    trainer: c.trainer,
    dayOfWeek: c.dayOfWeek,
    date: c.date,
    startTime: c.startTime,
    endTime: c.endTime,
    location: c.location,
    capacity: c.capacity,
    description: c.description,
    enrolledCount: c.enrolledUserIds.length,
    isBooked: c.enrolledUserIds.includes(req.user.id),
  }));
  return res.json({ classes: list });
});

router.post('/classes/:id/toggle', (req, res) => {
  const db = loadDb();
  const cls = db.classes.find((c) => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class or event not found' });

  const idx = cls.enrolledUserIds.indexOf(req.user.id);
  let isBooked = false;
  if (idx >= 0) {
    cls.enrolledUserIds.splice(idx, 1);
    isBooked = false;
  } else {
    if (cls.enrolledUserIds.length >= cls.capacity) {
      return res.status(400).json({ error: 'Class is currently at full capacity' });
    }
    cls.enrolledUserIds.push(req.user.id);
    isBooked = true;
  }

  saveDb(db);
  return res.json({
    id: cls.id,
    isBooked,
    enrolledCount: cls.enrolledUserIds.length,
  });
});

router.post('/reminders/:id/read', (req, res) => {
  const db = loadDb();
  const rem = db.reminders.find(
    (r) => r.id === req.params.id && r.userId === req.user.id
  );
  if (!rem) return res.status(404).json({ error: 'Reminder not found' });
  rem.read = true;
  saveDb(db);
  return res.json({ reminder: rem });
});

router.get('/payments', (req, res) => {
  const db = loadDb();
  const history = db.payments
    .filter((p) => p.userId === req.user.id)
    .sort((a, b) => b.paidDate.localeCompare(a.paidDate));
  return res.json({ payments: history });
});

router.post('/payments/request', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { method = 'Paid at Counter', note = '' } = req.body || {};
  const existingAwait = db.payments.find(
    (p) => p.userId === user.id && p.status === 'awaiting_approval'
  );
  if (existingAwait) {
    return res.status(409).json({
      error: `Payment ${existingAwait.billNumber || ''} is already marked paid and awaiting admin approval.`,
    });
  }

  const pendingBill = db.payments.find(
    (p) => p.userId === user.id && p.status === 'pending'
  );
  const selectedPlan =
    db.settings.plans.find((p) => p.name === user.membershipPlan) || db.settings.plans[0];

  let bill;
  if (pendingBill) {
    pendingBill.status = 'awaiting_approval';
    pendingBill.method = String(method);
    pendingBill.paidDate = today;
    pendingBill.note = String(note || `Marked paid by member (${method})`).trim();
    bill = pendingBill;
  } else {
    bill = {
      id: id('pay'),
      billNumber: `INV-${today.slice(0, 4)}-${String(db.payments.length + 101)}`,
      userId: user.id,
      amount: Number(user.feeAmount || selectedPlan.price),
      plan: user.membershipPlan || selectedPlan.name,
      paidDate: today,
      nextDueDate: addDays(today, selectedPlan.durationDays || 30),
      method: String(method),
      status: 'awaiting_approval',
      note: String(note || `Marked paid by member (${method})`).trim(),
      recordedBy: user.name,
    };
    db.payments.push(bill);
  }

  saveDb(db);
  return res.status(201).json({ bill });
});

function buildBiometrics(user, today) {
  const age = Number(user.age || 26);
  const heightCm = Number(user.heightCm || 174);
  const weightKg = Number(user.weightKg || 72);
  const heightFixed = Boolean(user.heightFixed);
  const lastHeight = user.lastHeightUpdatedAt || user.joinedAt || today;
  const lastWeight = user.lastWeightUpdatedAt || user.joinedAt || today;
  const heightReminderDue = !heightFixed && lastHeight <= addDays(today, -90);
  const weightReminderDue = lastWeight <= addDays(today, -30);

  return {
    age,
    heightCm,
    heightFixed,
    weightKg,
    bmi: computeBmi(weightKg, heightCm),
    lastHeightUpdatedAt: lastHeight,
    lastWeightUpdatedAt: lastWeight,
    heightReminderDue,
    weightReminderDue,
    daysPerWeek: Number(user.daysPerWeek || 4),
    goal: user.goal || 'Strength & Hypertrophy',
    weightHistory: user.weightHistory || [
      { date: lastWeight, weightKg, bmi: computeBmi(weightKg, heightCm) },
    ],
  };
}

router.get('/workout', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const biometrics = buildBiometrics(user, today);
  const planType = user.workoutPlanType || 'Push Pull Legs';
  const profile = {
    age: biometrics.age,
    heightCm: biometrics.heightCm,
    weightKg: biometrics.weightKg,
    daysPerWeek: biometrics.daysPerWeek,
    goal: biometrics.goal,
  };

  const weeklySchedule =
    planType === 'Custom' && Array.isArray(user.customSchedule)
      ? user.customSchedule
      : generateWeeklyPlan(planType, profile);

  const recommendedExercises = getRecommendedExercises(profile);
  const logs = (db.workoutLogs || []).filter((l) => l.userId === user.id);
  const todayLogs = logs.filter((l) => l.date === today);
  const todayCompletedIds = todayLogs.map((l) => l.exerciseId);
  const todayCalories = todayLogs.reduce((s, l) => s + Number(l.calories || 0), 0);

  const sevenDaysAgo = addDays(today, -6);
  const thirtyDaysAgo = addDays(today, -29);
  const weeklyCalories = logs
    .filter((l) => l.date >= sevenDaysAgo && l.date <= today)
    .reduce((s, l) => s + Number(l.calories || 0), 0);
  const monthlyCalories = logs
    .filter((l) => l.date >= thirtyDaysAgo && l.date <= today)
    .reduce((s, l) => s + Number(l.calories || 0), 0);

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    const dayLogs = logs.filter((l) => l.date === d);
    last7Days.push({
      date: d,
      calories: dayLogs.reduce((s, l) => s + Number(l.calories || 0), 0),
      count: dayLogs.length,
    });
  }

  // Monthly: 4 weekly buckets covering the last 28 days
  const monthlyWeeks = [];
  for (let w = 3; w >= 0; w--) {
    const endD = addDays(today, -w * 7);
    const startD = addDays(endD, -6);
    const bucketLogs = logs.filter((l) => l.date >= startD && l.date <= endD);
    monthlyWeeks.push({
      label: w === 0 ? 'This Wk' : `${startD.slice(5)}`,
      calories: bucketLogs.reduce((s, l) => s + Number(l.calories || 0), 0),
      count: bucketLogs.length,
    });
  }

  // Overall: grouped by YYYY-MM (up to last 6 months)
  const monthMap = new Map();
  for (const l of logs) {
    const mKey = String(l.date || '').slice(0, 7);
    if (!mKey) continue;
    const prev = monthMap.get(mKey) || { label: mKey, calories: 0, count: 0 };
    prev.calories += Number(l.calories || 0);
    prev.count += 1;
    monthMap.set(mKey, prev);
  }
  const overallMonths = Array.from(monthMap.values())
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(-6)
    .map((m) => ({
      ...m,
      label: m.label.slice(2), // e.g. "26-12"
    }));
  const overallCalories = logs.reduce((s, l) => s + Number(l.calories || 0), 0);
  const overallExercisesDone = logs.length;

  // Daily session breakdown (last 84 days) for the 2D Focus City heatmap
  const dailyMap = new Map();
  const eightyFourDaysAgo = addDays(today, -83);
  for (const l of logs) {
    if (!l.date || l.date < eightyFourDaysAgo || l.date > today) continue;
    const list = dailyMap.get(l.date) || [];
    list.push({
      id: l.id || `${l.date}-${l.exerciseId || list.length}`,
      title: l.name || l.exerciseName || 'Exercise',
      value: Number(l.calories || 0),
      startedAt: l.completedAt ? String(l.completedAt).slice(11, 16) : undefined,
    });
    dailyMap.set(l.date, list);
  }
  const dailyHistory = Array.from(dailyMap.entries()).map(([date, sessions]) => ({
    date,
    sessions,
  }));

  return res.json({
    activeMembership: user.status === 'active',
    membershipStatus: user.status,
    inactiveRetentionDays: Number(db.settings?.inactiveRetentionDays ?? 50),
    biometrics,
    planType,
    weeklySchedule,
    recommendedExercises,
    todayCompletedIds,
    dailyHistory,
    progress: {
      todayCalories,
      todayCompletedCount: todayLogs.length,
      weeklyCalories,
      monthlyCalories,
      overallCalories,
      overallExercisesDone,
      last7Days,
      monthlyWeeks,
      overallMonths,
      monthlyExercisesDone: logs.filter((l) => l.date >= thirtyDaysAgo && l.date <= today).length,
    },
  });
});

router.post('/workout/plan', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.status !== 'active') {
    return res.status(403).json({ error: 'Active membership required to modify workout plans.' });
  }

  const { planType, customSchedule } = req.body || {};
  if (planType) user.workoutPlanType = String(planType);
  if (Array.isArray(customSchedule)) {
    user.customSchedule = customSchedule;
  } else if (user.workoutPlanType === 'Custom' && !Array.isArray(user.customSchedule)) {
    user.customSchedule = generateWeeklyPlan('Custom', {
      age: user.age || 26,
      heightCm: user.heightCm || 174,
      weightKg: user.weightKg || 72,
      daysPerWeek: user.daysPerWeek || 4,
      goal: user.goal || 'Strength & Hypertrophy',
    });
  }

  saveDb(db);
  return res.json({ planType: user.workoutPlanType, customSchedule: user.customSchedule });
});

router.post('/workout/toggle-exercise', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.status !== 'active') {
    return res.status(403).json({ error: 'Active membership required to log workouts.' });
  }

  const { exerciseId, name, muscleGroup = 'General', durationMin = 10, calories = 60 } = req.body || {};
  if (!exerciseId || !name) {
    return res.status(400).json({ error: 'exerciseId and name are required' });
  }

  if (!db.workoutLogs) db.workoutLogs = [];
  const idx = db.workoutLogs.findIndex(
    (l) => l.userId === user.id && l.date === today && l.exerciseId === exerciseId
  );

  let completed = false;
  if (idx >= 0) {
    db.workoutLogs.splice(idx, 1);
    completed = false;
  } else {
    db.workoutLogs.push({
      id: id('wlog'),
      userId: user.id,
      date: today,
      exerciseId,
      name,
      muscleGroup,
      durationMin: Number(durationMin) || 10,
      calories: Number(calories) || 60,
      completedAt: new Date().toISOString(),
    });
    completed = true;
  }

  saveDb(db);
  return res.json({ completed, exerciseId });
});

router.patch('/biometrics', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { age, heightCm, heightFixed, weightKg, daysPerWeek, goal } = req.body || {};
  if (age !== undefined) user.age = Number(age);
  if (heightFixed !== undefined) user.heightFixed = Boolean(heightFixed);
  if (heightCm !== undefined && Number(heightCm) > 0) {
    user.heightCm = Number(heightCm);
    user.lastHeightUpdatedAt = today;
  }
  if (daysPerWeek !== undefined) user.daysPerWeek = Math.min(6, Math.max(3, Number(daysPerWeek)));
  if (goal !== undefined) user.goal = String(goal).trim();

  if (weightKg !== undefined && Number(weightKg) > 0) {
    const newW = Number(weightKg);
    user.weightKg = newW;
    user.lastWeightUpdatedAt = today;
    if (!Array.isArray(user.weightHistory)) user.weightHistory = [];
    const bmi = computeBmi(newW, user.heightCm || 174);
    const lastEntry = user.weightHistory[user.weightHistory.length - 1];
    if (lastEntry && lastEntry.date === today) {
      lastEntry.weightKg = newW;
      lastEntry.bmi = bmi;
    } else {
      user.weightHistory.push({ date: today, weightKg: newW, bmi });
    }
  }

  saveDb(db);
  return res.json({ biometrics: buildBiometrics(user, today) });
});

router.patch('/profile', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const {
    name,
    phone,
    goal,
    age,
    heightCm,
    heightFixed,
    weightKg,
    daysPerWeek,
    monthlyGoalSessions,
    password,
    emergencyContactName,
    emergencyContactPhone,
    medicalNotes,
    personalRecords,
  } = req.body || {};

  if (name !== undefined && String(name).trim()) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (goal !== undefined && String(goal).trim()) user.goal = String(goal).trim();
  if (age !== undefined && Number(age) > 0) user.age = Number(age);
  if (heightFixed !== undefined) user.heightFixed = Boolean(heightFixed);
  if (heightCm !== undefined && Number(heightCm) > 0) {
    user.heightCm = Number(heightCm);
    user.lastHeightUpdatedAt = today;
  }
  if (daysPerWeek !== undefined) user.daysPerWeek = Math.min(6, Math.max(3, Number(daysPerWeek)));
  if (monthlyGoalSessions !== undefined) {
    const parsed = Math.round(Number(monthlyGoalSessions));
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 31) {
      user.monthlyGoalSessions = parsed;
    }
  }
  if (emergencyContactName !== undefined) {
    user.emergencyContactName = String(emergencyContactName).trim();
  }
  if (emergencyContactPhone !== undefined) {
    user.emergencyContactPhone = String(emergencyContactPhone).trim();
  }
  if (medicalNotes !== undefined) {
    user.medicalNotes = String(medicalNotes).trim();
  }
  if (personalRecords && typeof personalRecords === 'object') {
    user.personalRecords = {
      squatKg: Math.max(0, Number(personalRecords.squatKg ?? user.personalRecords?.squatKg ?? 0)),
      benchKg: Math.max(0, Number(personalRecords.benchKg ?? user.personalRecords?.benchKg ?? 0)),
      deadliftKg: Math.max(0, Number(personalRecords.deadliftKg ?? user.personalRecords?.deadliftKg ?? 0)),
      ohpKg: Math.max(0, Number(personalRecords.ohpKg ?? user.personalRecords?.ohpKg ?? 0)),
    };
  }

  if (weightKg !== undefined && Number(weightKg) > 0) {
    const newW = Number(weightKg);
    user.weightKg = newW;
    user.lastWeightUpdatedAt = today;
    if (!Array.isArray(user.weightHistory)) user.weightHistory = [];
    const bmi = computeBmi(newW, user.heightCm || 174);
    const lastEntry = user.weightHistory[user.weightHistory.length - 1];
    if (lastEntry && lastEntry.date === today) {
      lastEntry.weightKg = newW;
      lastEntry.bmi = bmi;
    } else {
      user.weightHistory.push({ date: today, weightKg: newW, bmi });
    }
  }

  if (password && String(password).length >= 6) {
    user.passwordHash = bcrypt.hashSync(String(password), 10);
  }

  saveDb(db);
  const { passwordHash, ...safeUser } = user;
  return res.json({ user: safeUser });
});

const complaintRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Too many complaint submissions. Please wait a few minutes and try again.',
});

router.post('/complaints', complaintRateLimit, (req, res) => {
  const db = loadDb();
  const { category = 'General', subject, message } = req.body || {};
  if (!subject || !message) {
    return res.status(400).json({ error: 'Subject and message are required' });
  }
  if (!Array.isArray(db.complaints)) db.complaints = [];
  // Strictly anonymous: no userId, name, or email stored
  const entry = {
    id: id('cmp'),
    category: String(category).trim() || 'General',
    subject: String(subject).trim(),
    message: String(message).trim(),
    status: 'open',
    adminNote: '',
    createdAt: new Date().toISOString(),
  };
  db.complaints.unshift(entry);
  saveDb(db);
  return res.status(201).json({ submitted: true, id: entry.id });
});

// PRIVATE IN-APP CHAT WITH TRAINER (NO PHONE / WHATSAPP SHARED)
function buildCoachPeers(db) {
  const trainerUsers = (db.users || []).filter((u) => u.role === 'trainer' && u.status === 'active');
  const cards = db.settings?.trainers || [];
  const peers = [];
  const seen = new Set();

  cards.forEach((c) => {
    const first = String(c.name || '').split(' ')[0].toLowerCase();
    const matchedUser = trainerUsers.find(
      (u) => first && u.name.toLowerCase().includes(first)
    );
    const peerId = matchedUser ? matchedUser.id : c.id;
    if (!seen.has(peerId)) {
      seen.add(peerId);
      peers.push({
        id: peerId,
        cardId: c.id,
        name: c.name,
        designation: c.designation || matchedUser?.designation || 'Coach',
        photoUrl: c.photoUrl || '',
      });
    }
  });

  trainerUsers.forEach((u) => {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      peers.push({
        id: u.id,
        cardId: u.id,
        name: u.name,
        designation: u.designation || 'Trainer',
        photoUrl: '',
      });
    }
  });

  return peers;
}

router.get('/trainer-chats', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const chats = db.trainerChats || [];
  const coachPeers = buildCoachPeers(db);

  if (user.role === 'trainer') {
    const first = String(user.name || '').split(' ')[0].toLowerCase();
    const myCard = (db.settings?.trainers || []).find(
      (c) => first && String(c.name || '').toLowerCase().includes(first)
    );
    const myTrainerIds = new Set([user.id, ...(myCard ? [myCard.id] : [])]);

    const memberPeers = (db.users || [])
      .filter((u) => u.role === 'member' && u.status === 'active')
      .map((m) => ({
        id: m.id,
        name: m.name,
        designation: m.goal || m.membershipPlan || 'Active Member',
        photoUrl: '',
      }));

    const relevantMessages = chats
      .filter((c) => myTrainerIds.has(c.trainerId))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return res.json({
      peers: memberPeers,
      messages: relevantMessages,
    });
  }

  // Member view: list coaches (never exposing phone/email) and messages involving this member
  const relevantMessages = chats
    .filter((c) => c.memberId === user.id)
    .map((m) => {
      const matchedCoach = coachPeers.find(
        (cp) => cp.id === m.trainerId || cp.cardId === m.trainerId
      );
      return {
        ...m,
        trainerId: matchedCoach ? matchedCoach.id : m.trainerId,
      };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return res.json({
    peers: coachPeers,
    messages: relevantMessages,
  });
});

router.post('/trainer-chats', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'worker') {
    return res.status(403).json({ error: 'Trainer chat is available for members and trainers only.' });
  }

  const { peerId, text } = req.body || {};
  const cleanText = String(text || '').trim();
  if (!peerId || !cleanText) {
    return res.status(400).json({ error: 'Recipient and message text are required' });
  }
  if (!Array.isArray(db.trainerChats)) db.trainerChats = [];

  let trainerId = '';
  let memberId = '';

  if (user.role === 'trainer') {
    const targetMember = db.users.find(
      (u) => u.id === peerId && u.role === 'member' && u.status === 'active'
    );
    if (!targetMember) {
      return res.status(404).json({ error: 'Active member recipient not found' });
    }
    trainerId = user.id;
    memberId = targetMember.id;
  } else {
    const coachPeers = buildCoachPeers(db);
    const matchedCoach = coachPeers.find(
      (cp) => cp.id === peerId || cp.cardId === peerId
    );
    if (!matchedCoach) {
      return res.status(404).json({ error: 'Trainer recipient not found' });
    }
    trainerId = matchedCoach.id;
    memberId = user.id;
  }

  const msg = {
    id: id('tchat'),
    trainerId,
    memberId,
    senderId: user.id,
    senderRole: user.role,
    senderName: user.name,
    text: cleanText.slice(0, 1000),
    createdAt: new Date().toISOString(),
  };
  db.trainerChats.push(msg);
  saveDb(db);
  return res.status(201).json({ message: msg });
});

// IN-APP ADMIN QUERY THREADS (MEMBERS, TRAINERS & WORKERS -> ADMIN)
router.get('/queries', (req, res) => {
  const db = loadDb();
  const queries = (db.adminQueries || [])
    .filter((q) => q.userId === req.user.id)
    .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
  return res.json({ queries });
});

router.post('/queries', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { category = 'General', subject, message } = req.body || {};
  if (!subject || !message) {
    return res.status(400).json({ error: 'Subject and query message are required' });
  }
  if (!Array.isArray(db.adminQueries)) db.adminQueries = [];

  const nowIso = new Date().toISOString();
  const query = {
    id: id('qry'),
    userId: user.id,
    userRole: user.role,
    category: String(category).trim() || 'General',
    subject: String(subject).trim(),
    status: 'open',
    messages: [
      {
        id: id('qmsg'),
        senderId: user.id,
        senderRole: user.role,
        senderName: user.name,
        text: String(message).trim().slice(0, 1000),
        createdAt: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.adminQueries.unshift(query);
  saveDb(db);
  return res.status(201).json({ query });
});

router.post('/queries/:id/reply', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const query = (db.adminQueries || []).find(
    (q) => q.id === req.params.id && q.userId === req.user.id
  );
  if (!query) return res.status(404).json({ error: 'Query not found' });

  const cleanText = String(req.body?.text || '').trim();
  if (!cleanText) return res.status(400).json({ error: 'Reply text is required' });

  const nowIso = new Date().toISOString();
  query.messages.push({
    id: id('qmsg'),
    senderId: user.id,
    senderRole: user.role,
    senderName: user.name,
    text: cleanText.slice(0, 1000),
    createdAt: nowIso,
  });
  if (query.status === 'resolved') query.status = 'open';
  query.updatedAt = nowIso;
  saveDb(db);
  return res.json({ query });
});

// 1-ON-1 PERSONAL TRAINING SLOT BOOKING
router.get('/pt-slots', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const trainers = (db.users || [])
    .filter((u) => u.role === 'trainer' && u.status === 'active')
    .map((u) => ({
      id: u.id,
      name: u.name,
      designation: u.designation || 'Coach',
      shiftTiming: u.shiftTiming || '06:00 AM – 02:00 PM',
    }));

  const selectedTrainerId = String(req.query.trainerId || trainers[0]?.id || '');
  const selectedDate = String(req.query.date || today);
  const trainer = trainers.find((t) => t.id === selectedTrainerId) || trainers[0];

  const slots = [];
  if (trainer) {
    const shift = parseShiftTiming(trainer.shiftTiming);
    const bookedSet = new Set(
      (db.ptBookings || [])
        .filter(
          (b) =>
            b.trainerId === trainer.id &&
            b.date === selectedDate &&
            b.status === 'confirmed'
        )
        .map((b) => b.slotTime)
    );
    for (let m = shift.startMinutes; m + 60 <= shift.endMinutes; m += 60) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      const slotTime = `${hh}:${mm}`;
      slots.push({
        slotTime,
        booked: bookedSet.has(slotTime),
      });
    }
  }

  const myBookings = (db.ptBookings || [])
    .filter((b) => b.memberId === req.user.id && b.status === 'confirmed')
    .sort((a, b) => a.date.localeCompare(b.date) || a.slotTime.localeCompare(b.slotTime));

  return res.json({
    trainers,
    selectedTrainerId: trainer?.id || '',
    date: selectedDate,
    slots,
    myBookings,
  });
});

router.post('/pt-bookings', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user || user.role !== 'member' || user.status !== 'active') {
    return res.status(403).json({ error: 'Only active members can book 1-on-1 PT sessions.' });
  }
  const { trainerId, date, slotTime, goalNote = '' } = req.body || {};
  if (!trainerId || !date || !slotTime) {
    return res.status(400).json({ error: 'Trainer, date, and slotTime are required.' });
  }
  const trainer = db.users.find(
    (u) => u.id === trainerId && u.role === 'trainer' && u.status === 'active'
  );
  if (!trainer) return res.status(404).json({ error: 'Trainer not found' });

  if (!Array.isArray(db.ptBookings)) db.ptBookings = [];
  const conflict = db.ptBookings.find(
    (b) =>
      b.trainerId === trainer.id &&
      b.date === date &&
      b.slotTime === slotTime &&
      b.status === 'confirmed'
  );
  if (conflict) {
    return res.status(409).json({ error: 'That slot is already booked. Please pick another time.' });
  }

  const booking = {
    id: id('pt'),
    trainerId: trainer.id,
    trainerName: trainer.name,
    memberId: user.id,
    memberName: user.name,
    date: String(date),
    slotTime: String(slotTime),
    durationMin: 60,
    goalNote: String(goalNote).trim().slice(0, 160),
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };
  db.ptBookings.push(booking);
  db.reminders.push({
    id: id('rem'),
    userId: trainer.id,
    type: 'pt_booking',
    title: `New 1-on-1 PT Booking: ${user.name}`,
    message: `${date} at ${slotTime} (60 min)${booking.goalNote ? ` — ${booking.goalNote}` : ''}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
  return res.status(201).json({ booking });
});

router.delete('/pt-bookings/:id', (req, res) => {
  const db = loadDb();
  const booking = (db.ptBookings || []).find(
    (b) => b.id === req.params.id && b.memberId === req.user.id
  );
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  booking.status = 'cancelled';
  saveDb(db);
  return res.json({ cancelled: booking.id });
});

// INDIAN DIET, PROTEIN & WATER INTAKE TRACKER
router.get('/nutrition', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const date = String(req.query.date || today);
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const weightKg = Number(user.weightKg || 72);
  const goalLower = String(user.goal || '').toLowerCase();
  const isFatLoss = goalLower.includes('fat') || goalLower.includes('loss') || goalLower.includes('cut');
  const proteinTargetG = Math.round(weightKg * (isFatLoss || goalLower.includes('strength') || goalLower.includes('hypertrophy') ? 1.8 : 1.5));
  const calorieTarget = Math.round(weightKg * (isFatLoss ? 26 : 33));
  const waterTargetMl = Math.round((weightKg * 40) / 250) * 250;

  const log = (db.nutritionLogs || []).find((n) => n.userId === user.id && n.date === date) || {
    date,
    waterMl: 0,
    meals: [],
  };

  const proteinConsumedG = (log.meals || []).reduce((s, m) => s + Number(m.proteinG || 0), 0);
  const caloriesConsumed = (log.meals || []).reduce((s, m) => s + Number(m.calories || 0), 0);

  return res.json({
    date,
    targets: { proteinTargetG, calorieTarget, waterTargetMl },
    log,
    summary: { proteinConsumedG, caloriesConsumed, waterMl: log.waterMl || 0 },
  });
});

router.post('/nutrition/meal', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const { date = today, name, proteinG = 0, calories = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Meal name is required' });

  if (!Array.isArray(db.nutritionLogs)) db.nutritionLogs = [];
  let log = db.nutritionLogs.find((n) => n.userId === req.user.id && n.date === date);
  if (!log) {
    log = { id: id('nut'), userId: req.user.id, date, waterMl: 0, meals: [] };
    db.nutritionLogs.push(log);
  }
  const nowIst = new Date(Date.now() + 330 * 60000);
  const time = `${String(nowIst.getUTCHours()).padStart(2, '0')}:${String(nowIst.getUTCMinutes()).padStart(2, '0')}`;
  const meal = {
    id: id('meal'),
    name: String(name).trim().slice(0, 120),
    proteinG: Math.max(0, Number(proteinG)),
    calories: Math.max(0, Number(calories)),
    time,
  };
  log.meals.push(meal);
  saveDb(db);
  return res.status(201).json({ meal, log });
});

router.delete('/nutrition/meal/:mealId', (req, res) => {
  const db = loadDb();
  const date = String(req.query.date || toDateStr(new Date()));
  const log = (db.nutritionLogs || []).find((n) => n.userId === req.user.id && n.date === date);
  if (!log) return res.status(404).json({ error: 'Nutrition log not found' });
  const idx = log.meals.findIndex((m) => m.id === req.params.mealId);
  if (idx === -1) return res.status(404).json({ error: 'Meal not found' });
  log.meals.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.mealId, log });
});

router.post('/nutrition/water', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const { date = today, deltaMl = 250 } = req.body || {};
  if (!Array.isArray(db.nutritionLogs)) db.nutritionLogs = [];
  let log = db.nutritionLogs.find((n) => n.userId === req.user.id && n.date === date);
  if (!log) {
    log = { id: id('nut'), userId: req.user.id, date, waterMl: 0, meals: [] };
    db.nutritionLogs.push(log);
  }
  log.waterMl = Math.max(0, Math.min(8000, Number(log.waterMl || 0) + Number(deltaMl)));
  saveDb(db);
  return res.json({ waterMl: log.waterMl, log });
});

// TRAINER-VERIFIED MEMBER BADGES
router.post('/trainer-badges', (req, res) => {
  const db = loadDb();
  const trainer = (db.users || []).find((u) => u.id === req.user.id);
  if (!trainer || trainer.role !== 'trainer' || trainer.status !== 'active') {
    return res.status(403).json({
      error: 'Only active gym trainers can verify and award badges to members.',
    });
  }

  const { memberId, badgeId, customLabel = '', icon = 'award', note = '' } = req.body || {};
  const member = (db.users || []).find(
    (u) => u.id === memberId && u.role === 'member' && u.status === 'active'
  );
  if (!member) {
    return res.status(404).json({ error: 'Active gym member not found' });
  }

  const preset = BADGE_CATALOG.find((b) => b.id === badgeId);
  const label = preset ? preset.label : String(customLabel || '').trim().slice(0, 60);
  const resolvedIcon = preset ? preset.icon : String(icon || 'award');
  const resolvedBadgeId = preset
    ? preset.id
    : `custom_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

  if (!label) {
    return res.status(400).json({ error: 'Select a badge or enter a custom badge title.' });
  }

  if (!Array.isArray(db.memberBadges)) db.memberBadges = [];
  const duplicate = db.memberBadges.find(
    (b) =>
      b.memberId === member.id &&
      b.trainerId === trainer.id &&
      b.label.toLowerCase() === label.toLowerCase()
  );
  if (duplicate) {
    return res.status(409).json({
      error: `You have already awarded "${label}" to ${member.name}.`,
    });
  }

  const today = toDateStr(new Date());
  const badgeEntry = {
    id: id('mbdg'),
    memberId: member.id,
    badgeId: resolvedBadgeId,
    label,
    icon: resolvedIcon,
    trainerId: trainer.id,
    trainerName: trainer.name,
    note: String(note || '').trim().slice(0, 160),
    awardedDate: today,
    awardedAt: new Date().toISOString(),
  };
  db.memberBadges.unshift(badgeEntry);

  db.reminders.push({
    id: id('rem'),
    userId: member.id,
    type: 'announcement',
    title: `Badge Earned: ${label}`,
    message: `Coach ${trainer.name} verified your milestone in person and awarded you the "${label}" badge.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  saveDb(db);
  return res.status(201).json({
    badge: badgeEntry,
    awardedBadges: getTrainerAwardedBadges(trainer.id, db),
  });
});

router.delete('/trainer-badges/:id', (req, res) => {
  const db = loadDb();
  if (!Array.isArray(db.memberBadges)) db.memberBadges = [];
  const idx = db.memberBadges.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Badge record not found' });

  const item = db.memberBadges[idx];
  if (req.user.role !== 'admin' && item.trainerId !== req.user.id) {
    return res.status(403).json({ error: 'Only the trainer who awarded this badge or an admin can remove it.' });
  }

  db.memberBadges.splice(idx, 1);
  saveDb(db);
  return res.json({
    deleted: req.params.id,
    awardedBadges: getTrainerAwardedBadges(req.user.id, db),
  });
});

module.exports = router;
