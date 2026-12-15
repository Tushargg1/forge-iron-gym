const express = require('express');
const { loadDb, saveDb, id } = require('../db');
const { authenticate } = require('../middleware/auth');
const { computeStreaks, getFeeStatus, toDateStr } = require('../utils/streaks');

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

  return res.json({
    user: safeUser,
    streaks,
    feeInfo,
    attendanceDates: dates,
    recentAttendance: userAttendance.slice(0, 14),
    reminders,
    bookedClasses,
    settings: publicSettings,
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

router.post('/checkin', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const { workoutType = 'Strength', note = '', qrCode = '' } = req.body || {};

  const expectedCode = (db.settings.checkInCode || 'FORGE-IRON-CHECKIN').trim().toUpperCase();
  const scannedCode = extractQrCode(qrCode);
  if (!scannedCode || scannedCode !== expectedCode) {
    return res.status(400).json({
      error: 'Invalid or missing gym QR code. Please scan the QR code at the gym front desk.',
    });
  }

  const existing = db.attendance.find(
    (a) => a.userId === req.user.id && a.date === today
  );
  if (existing) {
    return res.status(409).json({ error: 'You have already checked in today.' });
  }

  const record = {
    id: id('att'),
    userId: req.user.id,
    date: today,
    checkInTime: new Date().toISOString(),
    workoutType: String(workoutType).trim() || 'Open Gym',
    note: String(note).trim(),
    markedBy: 'qr-scan',
  };

  db.attendance.push(record);
  saveDb(db);

  const dates = db.attendance
    .filter((a) => a.userId === req.user.id)
    .map((a) => a.date);
  const streaks = computeStreaks(dates, today);

  return res.status(201).json({ record, streaks });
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

module.exports = router;
