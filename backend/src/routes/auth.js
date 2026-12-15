const express = require('express');
const bcrypt = require('bcryptjs');
const { loadDb, saveDb, id } = require('../db');
const { signToken, authenticate } = require('../middleware/auth');
const { toDateStr, addDays } = require('../utils/streaks');

const router = express.Router();

function sanitizeUser(u) {
  const { passwordHash, ...safe } = u;
  return safe;
}

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = loadDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
  );

  if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.status === 'inactive') {
    return res.status(403).json({ error: 'Account is inactive. Contact gym administration.' });
  }

  const token = signToken(user);
  return res.json({ token, user: sanitizeUser(user) });
});

router.post('/register', (req, res) => {
  const { name, email, phone, password, membershipPlan, goal } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const db = loadDb();
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const selectedPlan =
    db.settings.plans.find((p) => p.name === membershipPlan) || db.settings.plans[0];
  const today = toDateStr(new Date());
  const colors = ['#E85D26', '#2E9E6B', '#3B82F6', '#D97706', '#8B5CF6', '#14B8A6'];

  const newUser = {
    id: id('usr'),
    name: String(name).trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    passwordHash: bcrypt.hashSync(String(password), 10),
    role: 'member',
    membershipPlan: selectedPlan.name,
    feeAmount: selectedPlan.price,
    lastPaidDate: '',
    feeDueDate: today,
    status: 'pending',
    avatarColor: colors[db.users.length % colors.length],
    joinedAt: today,
    goal: String(goal || 'General Strength').trim(),
    age: 25,
    heightCm: 172,
    heightFixed: false,
    weightKg: 72,
    lastHeightUpdatedAt: today,
    lastWeightUpdatedAt: today,
    daysPerWeek: 4,
    workoutPlanType: 'Push Pull Legs',
    customSchedule: null,
    weightHistory: [{ date: today, weightKg: 72, bmi: 24.3 }],
    inactiveSince: null,
  };

  db.users.push(newUser);
  const billNo = `INV-${today.slice(0, 4)}-${String(db.payments.length + 101)}`;
  db.payments.push({
    id: id('pay'),
    billNumber: billNo,
    userId: newUser.id,
    amount: selectedPlan.price,
    plan: selectedPlan.name,
    paidDate: today,
    nextDueDate: addDays(today, selectedPlan.durationDays),
    method: 'Pending Payment',
    status: 'pending',
    note: 'New membership bill — awaiting admin approval',
    recordedBy: 'Self-Signup',
  });
  saveDb(db);

  const token = signToken(newUser);
  return res.status(201).json({ token, user: sanitizeUser(newUser) });
});

router.get('/me', authenticate, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ user: sanitizeUser(user) });
});

module.exports = router;
