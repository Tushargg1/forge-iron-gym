const express = require('express');
const bcrypt = require('bcryptjs');
const { loadDb, saveDb, id } = require('../db');
const { authenticate } = require('../middleware/auth');
const { computeStreaks, getFeeStatus, toDateStr, addDays } = require('../utils/streaks');
const { evaluateTrainerMetrics, enrichTrainerCards } = require('../utils/trainerMetrics');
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

  return res.json({
    user: safeUser,
    streaks,
    todayAttendance,
    recentAttendance: userAttendance.slice(0, 20),
    todayFloorLog,
    classes,
    trainerScore: staffMetrics.score,
    memberRating: staffMetrics.memberRating,
    timingAlerts: staffMetrics.alerts,
    adminAlerts: staffReminders,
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

  return res.json({
    activeMembership: user.status === 'active',
    membershipStatus: user.status,
    inactiveRetentionDays: Number(db.settings?.inactiveRetentionDays ?? 50),
    biometrics,
    planType,
    weeklySchedule,
    recommendedExercises,
    todayCompletedIds,
    progress: {
      todayCalories,
      todayCompletedCount: todayLogs.length,
      weeklyCalories,
      monthlyCalories,
      last7Days,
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

router.post('/complaints', (req, res) => {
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

module.exports = router;
