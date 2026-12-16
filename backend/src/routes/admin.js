const express = require('express');
const bcrypt = require('bcryptjs');
const { loadDb, saveDb, id, purgeExpiredInactiveData } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { computeStreaks, getFeeStatus, toDateStr, addDays } = require('../utils/streaks');
const { computeBmi } = require('../utils/workoutEngine');
const { evaluateTrainerMetrics, parseShiftTiming, getIstMinutesFromIso } = require('../utils/trainerMetrics');
const { computeMemberBadges, getTrainerAwardedBadges } = require('../utils/badges');

const router = express.Router();

router.use(authenticate, requireAdmin);

function sanitizeUser(u) {
  const { passwordHash, ...safe } = u;
  return safe;
}

router.get('/overview', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const members = db.users.filter((u) => u.role === 'member');
  const activeMembers = members.filter((u) => u.status === 'active');
  const checkedInToday = db.attendance.filter((a) => a.date === today);

  let overdueCount = 0;
  let dueSoonCount = 0;
  for (const m of activeMembers) {
    const f = getFeeStatus(m.feeDueDate, today);
    if (f.status === 'overdue') overdueCount += 1;
    else if (f.status === 'due_soon') dueSoonCount += 1;
  }

  const totalRevenue = db.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  // 7-day attendance trend
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    const count = db.attendance.filter((a) => a.date === d).length;
    last7Days.push({ date: d, count });
  }

  const staffUsers = db.users.filter((u) => u.role === 'trainer' || u.role === 'worker');
  const staffIds = new Set(staffUsers.map((u) => u.id));
  const staffOnFloorToday = checkedInToday.filter((a) => staffIds.has(a.userId) && !a.checkOutTime).length;
  const membersOnFloorToday = checkedInToday.filter((a) => !staffIds.has(a.userId) && !a.checkOutTime).length;
  const trainerAlertCount = staffUsers.reduce(
    (sum, s) => sum + evaluateTrainerMetrics(s, db.attendance, db.classes, today).alerts.length,
    0
  );

  return res.json({
    kpis: {
      totalMembers: members.length,
      activeMembers: activeMembers.length,
      totalStaff: staffUsers.length,
      checkedInToday: checkedInToday.length,
      membersOnFloorToday,
      staffOnFloorToday,
      trainerAlertCount,
      overdueCount,
      dueSoonCount,
      totalClasses: db.classes.length,
      totalRevenue,
    },
    last7Days,
    settings: db.settings,
  });
});

// MEMBERS CRUD
router.get('/members', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const members = db.users
    .filter((u) => u.role === 'member')
    .map((u) => {
      const dates = db.attendance.filter((a) => a.userId === u.id).map((a) => a.date);
      const streaks = computeStreaks(dates, today);
      const feeInfo = getFeeStatus(u.feeDueDate, today);
      return {
        ...sanitizeUser(u),
        streaks,
        feeInfo,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return res.json({ members });
});

router.post('/members', (req, res) => {
  const { name, email, phone, password, membershipPlan, goal, feeDueDate } = req.body || {};
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const db = loadDb();
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'Email already exists' });
  }

  const plan = db.settings.plans.find((p) => p.name === membershipPlan) || db.settings.plans[0];
  const today = toDateStr(new Date());
  const colors = ['#E85D26', '#2E9E6B', '#3B82F6', '#D97706', '#8B5CF6', '#14B8A6'];

  const newMember = {
    id: id('usr'),
    name: String(name).trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    passwordHash: bcrypt.hashSync(String(password || 'member123'), 10),
    role: 'member',
    membershipPlan: plan.name,
    feeAmount: plan.price,
    lastPaidDate: today,
    feeDueDate: feeDueDate || addDays(today, plan.durationDays),
    status: 'active',
    avatarColor: colors[db.users.length % colors.length],
    joinedAt: today,
    goal: String(goal || 'General Strength').trim(),
  };

  db.users.push(newMember);
  saveDb(db);
  return res.status(201).json({ member: sanitizeUser(newMember) });
});

router.patch('/members/:id', (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Member not found' });

  const { name, phone, membershipPlan, feeAmount, feeDueDate, status, goal, password } =
    req.body || {};

  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (membershipPlan !== undefined) {
    user.membershipPlan = String(membershipPlan);
    const matchedPlan = db.settings.plans.find((p) => p.name === membershipPlan);
    if (matchedPlan && feeAmount === undefined) {
      user.feeAmount = matchedPlan.price;
    }
  }
  if (feeAmount !== undefined) user.feeAmount = Number(feeAmount);
  if (feeDueDate !== undefined) user.feeDueDate = String(feeDueDate);
  if (status !== undefined) {
    user.status = String(status);
    if (user.status === 'active') {
      user.inactiveSince = null;
    } else {
      if (!user.inactiveSince) {
        user.inactiveSince = toDateStr(new Date());
      }
      // Remove trainer ratings from inactive/paused members immediately
      db.trainerRatings = (db.trainerRatings || []).filter((r) => r.memberId !== user.id);
    }
  }
  if (goal !== undefined) user.goal = String(goal).trim();
  if (password && String(password).length >= 6) {
    user.passwordHash = bcrypt.hashSync(String(password), 10);
  }

  saveDb(db);
  return res.json({ member: sanitizeUser(user) });
});

router.delete('/members/:id', (req, res) => {
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role !== 'admin');
  if (idx === -1) return res.status(404).json({ error: 'Member not found' });

  const removed = db.users.splice(idx, 1)[0];
  db.attendance = db.attendance.filter((a) => a.userId !== removed.id);
  db.reminders = db.reminders.filter((r) => r.userId !== removed.id);
  db.trainerRatings = (db.trainerRatings || []).filter((r) => r.memberId !== removed.id);
  db.classes.forEach((c) => {
    c.enrolledUserIds = c.enrolledUserIds.filter((uid) => uid !== removed.id);
  });
  saveDb(db);
  return res.json({ deleted: removed.id });
});

router.post('/members/:id/approve', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Member not found' });

  const { plan, method = 'UPI', note = 'Membership approved & bill settled' } = req.body || {};
  const selectedPlan =
    db.settings.plans.find((p) => p.name === (plan || user.membershipPlan)) || db.settings.plans[0];
  const nextDueDate = addDays(today, selectedPlan.durationDays || 30);

  user.membershipPlan = selectedPlan.name;
  user.feeAmount = selectedPlan.price;
  user.status = 'active';
  user.inactiveSince = null;
  user.lastPaidDate = today;
  user.feeDueDate = nextDueDate;

  const pendingBill = db.payments.find(
    (p) =>
      p.userId === user.id &&
      (p.status === 'pending' || p.status === 'awaiting_approval')
  );
  let bill;
  if (pendingBill) {
    pendingBill.status = 'paid';
    pendingBill.plan = selectedPlan.name;
    pendingBill.amount = selectedPlan.price;
    pendingBill.paidDate = today;
    pendingBill.nextDueDate = nextDueDate;
    pendingBill.method = pendingBill.method && pendingBill.method !== 'Pending Payment' ? pendingBill.method : method;
    pendingBill.note = note;
    pendingBill.recordedBy = req.user.name;
    bill = pendingBill;
  } else {
    bill = {
      id: id('pay'),
      billNumber: `INV-${today.slice(0, 4)}-${String(db.payments.length + 101)}`,
      userId: user.id,
      amount: selectedPlan.price,
      plan: selectedPlan.name,
      paidDate: today,
      nextDueDate,
      method,
      status: 'paid',
      note,
      recordedBy: req.user.name,
    };
    db.payments.push(bill);
  }

  db.reminders.push({
    id: id('rem'),
    userId: user.id,
    type: 'announcement',
    title: 'Membership Approved!',
    message: `Welcome ${user.name}! Your ${selectedPlan.name} plan (Bill ${bill.billNumber}, ₹${selectedPlan.price}) is now active until ${nextDueDate}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  saveDb(db);
  return res.json({ member: sanitizeUser(user), bill });
});

router.get('/members/:id/record', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Member not found' });

  const requestedMonth = String(req.query.month || today.slice(0, 7));
  const month = /^\d{4}-\d{2}$/.test(requestedMonth) ? requestedMonth : today.slice(0, 7);
  const lateThreshold = Number(db.settings?.lateThresholdMinutes ?? 15);
  const earlyExitThreshold = Number(db.settings?.earlyExitThresholdMinutes ?? 15);
  const isStaff = user.role === 'trainer' || user.role === 'worker';
  const shift = isStaff ? parseShiftTiming(user.shiftTiming) : null;

  const attendanceList = db.attendance
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const streaks = computeStreaks(attendanceList.map((a) => a.date), today);
  const feeInfo = getFeeStatus(user.feeDueDate, today);

  const enrichAttendance = (a) => {
    const entryMin = getIstMinutesFromIso(a.checkInTime);
    const exitMin = getIstMinutesFromIso(a.checkOutTime);
    const lateByMinutes =
      shift && entryMin !== null ? Math.max(0, entryMin - shift.startMinutes) : 0;
    const earlyByMinutes =
      shift && exitMin !== null ? Math.max(0, shift.endMinutes - exitMin) : 0;
    const isLate = Boolean(shift && lateByMinutes > lateThreshold);
    const isEarlyExit = Boolean(shift && a.checkOutTime && earlyByMinutes > earlyExitThreshold);
    return {
      ...a,
      lateByMinutes,
      earlyByMinutes,
      isLate,
      isEarlyExit,
    };
  };

  const monthAttendance = attendanceList
    .filter((a) => a.date.startsWith(month))
    .map(enrichAttendance);

  // Build full month calendar with Present / Late / Early Exit / Absent / Closed / Upcoming
  const [yr, mo] = month.split('-').map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const attMap = new Map(monthAttendance.map((a) => [a.date, a]));
  const overrides = db.settings?.calendarOverrides || {};
  const joinedAt = user.joinedAt || '2024-01-01';

  const monthCalendar = [];
  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let earlyExitDays = 0;
  let closedDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${month}-${String(day).padStart(2, '0')}`;
    const weekday = new Date(yr, mo - 1, day).getDay();
    const ov = overrides[dateStr];
    const att = attMap.get(dateStr);

    let status = 'upcoming';
    if (att) {
      presentDays += 1;
      if (att.isLate) lateDays += 1;
      if (att.isEarlyExit) earlyExitDays += 1;
      if (att.isLate && att.isEarlyExit) status = 'late_and_early';
      else if (att.isLate) status = 'late';
      else if (att.isEarlyExit) status = 'early_exit';
      else status = 'present';
    } else if (ov?.closed) {
      status = 'closed';
      closedDays += 1;
    } else if (dateStr > today) {
      status = 'upcoming';
    } else if (dateStr < joinedAt) {
      status = 'before_join';
    } else {
      status = 'absent';
      absentDays += 1;
    }

    monthCalendar.push({
      date: dateStr,
      day,
      weekday,
      status,
      checkInTime: att?.checkInTime || null,
      checkOutTime: att?.checkOutTime || null,
      durationMinutes: att?.durationMinutes || null,
      lateByMinutes: att?.lateByMinutes || 0,
      earlyByMinutes: att?.earlyByMinutes || 0,
      workoutType: att?.workoutType || '',
      reason: ov?.reason || '',
    });
  }

  const allWorkoutLogs = (db.workoutLogs || [])
    .filter((l) => l.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const monthWorkoutLogs = allWorkoutLogs.filter((l) => l.date.startsWith(month));

  const sevenDaysAgo = addDays(today, -6);
  const thirtyDaysAgo = addDays(today, -29);
  const weeklyCalories = allWorkoutLogs
    .filter((l) => l.date >= sevenDaysAgo && l.date <= today)
    .reduce((s, l) => s + Number(l.calories || 0), 0);
  const monthlyCalories = monthWorkoutLogs.reduce((s, l) => s + Number(l.calories || 0), 0);

  const allPayments = db.payments
    .filter((p) => p.userId === user.id)
    .sort((a, b) => b.paidDate.localeCompare(a.paidDate));
  const monthPayments = allPayments.filter((p) => (p.paidDate || '').startsWith(month));

  const enrolledClasses = db.classes
    .filter((c) => c.enrolledUserIds.includes(user.id))
    .map((c) => ({
      id: c.id,
      title: c.title,
      dayOfWeek: c.dayOfWeek,
      startTime: c.startTime,
      endTime: c.endTime,
    }));

  const heightCm = Number(user.heightCm || 174);
  const weightKg = Number(user.weightKg || 72);

  const totalMinutesLogged = attendanceList.reduce(
    (s, a) => s + Number(a.durationMinutes || 0),
    0
  );
  const monthMinutesLogged = monthAttendance.reduce(
    (s, a) => s + Number(a.durationMinutes || 0),
    0
  );

  const firstName = user.name.split(' ')[0].toLowerCase();
  const assignedClasses =
    user.role === 'trainer'
      ? db.classes
          .filter((c) => c.trainer.toLowerCase().includes(firstName))
          .map((c) => ({
            id: c.id,
            title: c.title,
            category: c.category,
            dayOfWeek: c.dayOfWeek,
            startTime: c.startTime,
            endTime: c.endTime,
            location: c.location,
            capacity: c.capacity,
            enrolledCount: c.enrolledUserIds.length,
          }))
      : [];

  return res.json({
    month,
    thresholds: {
      lateThresholdMinutes: lateThreshold,
      earlyExitThresholdMinutes: earlyExitThreshold,
    },
    monthSummary: {
      presentDays,
      absentDays,
      lateDays,
      earlyExitDays,
      closedDays,
      monthlyHours: Math.round((monthMinutesLogged / 60) * 10) / 10,
      monthlyCalories,
    },
    monthCalendar,
    member: {
      ...sanitizeUser(user),
      bmi: computeBmi(weightKg, heightCm),
    },
    streaks,
    feeInfo,
    recentAttendance: monthAttendance,
    workoutLogs: monthWorkoutLogs,
    calorieSummary: {
      weeklyCalories,
      monthlyCalories,
      totalWorkoutsLogged: monthWorkoutLogs.length,
    },
    attendanceSummary: {
      totalMinutesLogged,
      monthlyHours: Math.round((monthMinutesLogged / 60) * 10) / 10,
    },
    trainerMetrics:
      user.role === 'trainer' || user.role === 'worker'
        ? evaluateTrainerMetrics(user, db.attendance, db.classes, today, db)
        : null,
    awardedBadges: user.role === 'trainer' ? getTrainerAwardedBadges(user.id, db) : [],
    awardedBadgesCount: user.role === 'trainer' ? getTrainerAwardedBadges(user.id, db).length : 0,
    badges: user.role === 'member' ? computeMemberBadges(user, db) : [],
    payments: monthPayments.length > 0 ? monthPayments : allPayments,
    enrolledClasses,
    assignedClasses,
  });
});

// ATTENDANCE MANAGEMENT
router.get('/attendance', (req, res) => {
  const db = loadDb();
  const { date, userId } = req.query;
  const userMap = new Map(db.users.map((u) => [u.id, u]));

  let list = db.attendance.slice();
  if (date) list = list.filter((a) => a.date === date);
  if (userId) list = list.filter((a) => a.userId === userId);

  list.sort((a, b) => b.date.localeCompare(a.date) || b.checkInTime.localeCompare(a.checkInTime));

  const enriched = list.map((a) => {
    const u = userMap.get(a.userId);
    return {
      ...a,
      memberName: u ? u.name : 'Unknown',
      memberEmail: u ? u.email : '',
      userRole: u ? u.role : 'member',
      designation: u?.designation || '',
      avatarColor: u ? u.avatarColor : '#666',
    };
  });

  return res.json({ attendance: enriched });
});

router.post('/attendance', (req, res) => {
  const db = loadDb();
  const { userId, date = toDateStr(new Date()), workoutType = 'Open Gym', note = '' } =
    req.body || {};

  if (!userId) return res.status(400).json({ error: 'userId is required' });
  const user = db.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const existing = db.attendance.find((a) => a.userId === userId && a.date === date);
  if (existing) {
    return res.status(409).json({ error: `${user.name} already checked in on ${date}` });
  }

  const record = {
    id: id('att'),
    userId,
    date,
    checkInTime: new Date().toISOString(),
    checkOutTime: null,
    durationMinutes: null,
    workoutType,
    note,
    markedBy: 'admin',
    exitMarkedBy: null,
  };

  db.attendance.push(record);
  saveDb(db);
  return res.status(201).json({
    record: {
      ...record,
      memberName: user.name,
      memberEmail: user.email,
      userRole: user.role,
      designation: user.designation || '',
      avatarColor: user.avatarColor || '#666',
    },
  });
});

router.post('/attendance/:id/exit', (req, res) => {
  const db = loadDb();
  const record = db.attendance.find((a) => a.id === req.params.id);
  if (!record) return res.status(404).json({ error: 'Attendance record not found' });
  if (record.checkOutTime) {
    return res.status(409).json({ error: 'Exit already marked for this record' });
  }
  const nowIso = new Date().toISOString();
  const startMs = new Date(record.checkInTime).getTime();
  record.checkOutTime = nowIso;
  record.durationMinutes = Math.max(1, Math.round((new Date(nowIso).getTime() - startMs) / 60000));
  record.exitMarkedBy = 'admin';
  saveDb(db);
  return res.json({ record });
});

// STAFF (TRAINERS & WORKERS) LOGIN ACCOUNTS
router.get('/staff', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const staff = db.users
    .filter((u) => u.role === 'trainer' || u.role === 'worker')
    .map((u) => {
      const metrics = evaluateTrainerMetrics(u, db.attendance, db.classes, today, db);
      return {
        ...sanitizeUser(u),
        streaks: metrics.streaks,
        todayRecord: metrics.todayRecord,
        trainerScore: metrics.score,
        memberRating: metrics.memberRating,
        timingAlerts: metrics.alerts,
        awardedBadgesCount: u.role === 'trainer' ? getTrainerAwardedBadges(u.id, db).length : 0,
      };
    })
    .sort((a, b) => (b.trainerScore?.total || 0) - (a.trainerScore?.total || 0));

  return res.json({ staff });
});

router.post('/staff/:id/alert', (req, res) => {
  const db = loadDb();
  const staffUser = db.users.find(
    (u) => u.id === req.params.id && (u.role === 'trainer' || u.role === 'worker')
  );
  if (!staffUser) return res.status(404).json({ error: 'Staff member not found' });

  const { title, message } = req.body || {};
  const reminder = {
    id: id('rem'),
    userId: staffUser.id,
    type: 'timing_alert',
    title: String(title || 'Trainer Timing & Shift Alert').trim(),
    message: String(
      message ||
        `Please check your shift (${staffUser.shiftTiming || 'Daily'}) and class schedule timings, and scan reception QR at Entry & Exit.`
    ).trim(),
    read: false,
    createdAt: new Date().toISOString(),
  };

  db.reminders.push(reminder);
  saveDb(db);
  return res.status(201).json({ reminder });
});

router.post('/staff', (req, res) => {
  const {
    name,
    email,
    phone = '',
    password,
    role = 'trainer',
    designation = '',
    department = '',
    shiftTiming = '',
  } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  if (!['trainer', 'worker'].includes(role)) {
    return res.status(400).json({ error: 'Role must be trainer or worker' });
  }

  const db = loadDb();
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const today = toDateStr(new Date());
  const colors = ['#E85D26', '#2E9E6B', '#3B82F6', '#14B8A6'];
  const defaultPass = role === 'trainer' ? 'trainer123' : 'worker123';
  const finalDesignation =
    String(designation).trim() || (role === 'trainer' ? 'Floor Strength Coach' : 'Gym Operations Staff');

  const staffUser = {
    id: id('usr'),
    name: String(name).trim(),
    email: cleanEmail,
    phone: String(phone).trim(),
    passwordHash: bcrypt.hashSync(String(password || defaultPass), 10),
    role,
    designation: finalDesignation,
    department: String(department).trim() || (role === 'trainer' ? 'Coaching' : 'Operations'),
    shiftTiming: String(shiftTiming).trim() || '06:00 AM – 02:00 PM',
    membershipPlan: 'Staff Access',
    feeAmount: 0,
    lastPaidDate: today,
    feeDueDate: addDays(today, 365),
    status: 'active',
    avatarColor: colors[db.users.length % colors.length],
    joinedAt: today,
    goal: finalDesignation,
  };

  db.users.push(staffUser);
  saveDb(db);
  return res.status(201).json({ staffMember: sanitizeUser(staffUser) });
});

router.patch('/staff/:id', (req, res) => {
  const db = loadDb();
  const user = db.users.find(
    (u) => u.id === req.params.id && (u.role === 'trainer' || u.role === 'worker')
  );
  if (!user) return res.status(404).json({ error: 'Staff account not found' });

  const { name, phone, role, designation, department, shiftTiming, status, password } =
    req.body || {};

  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (role === 'trainer' || role === 'worker') user.role = role;
  if (designation !== undefined) {
    user.designation = String(designation).trim();
    user.goal = user.designation;
  }
  if (department !== undefined) user.department = String(department).trim();
  if (shiftTiming !== undefined) user.shiftTiming = String(shiftTiming).trim();
  if (status !== undefined) user.status = String(status);
  if (password && String(password).length >= 6) {
    user.passwordHash = bcrypt.hashSync(String(password), 10);
  }

  saveDb(db);
  return res.json({ staffMember: sanitizeUser(user) });
});

router.delete('/staff/:id', (req, res) => {
  const db = loadDb();
  const idx = db.users.findIndex(
    (u) => u.id === req.params.id && (u.role === 'trainer' || u.role === 'worker')
  );
  if (idx === -1) return res.status(404).json({ error: 'Staff account not found' });
  const removed = db.users.splice(idx, 1)[0];
  db.attendance = db.attendance.filter((a) => a.userId !== removed.id);
  if (removed.role === 'trainer') {
    db.memberBadges = (db.memberBadges || []).filter((b) => b.trainerId !== removed.id);
  }
  saveDb(db);
  return res.json({ deleted: removed.id });
});

router.delete('/attendance/:id', (req, res) => {
  const db = loadDb();
  const idx = db.attendance.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Attendance record not found' });
  db.attendance.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.id });
});

// CLASSES & EVENTS CRUD
router.get('/classes', (req, res) => {
  const db = loadDb();
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const classes = db.classes.map((c) => ({
    ...c,
    enrolledCount: c.enrolledUserIds.length,
    enrolledMembers: c.enrolledUserIds
      .map((uid) => userMap.get(uid))
      .filter(Boolean)
      .map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone })),
  }));
  return res.json({ classes });
});

router.post('/classes', (req, res) => {
  const {
    title,
    category = 'Class',
    trainer,
    dayOfWeek = 'Monday',
    date = '',
    startTime = '07:00',
    endTime = '08:00',
    location = 'Main Floor',
    capacity = 20,
    description = '',
  } = req.body || {};

  if (!title || !trainer) {
    return res.status(400).json({ error: 'Title and trainer are required' });
  }

  const db = loadDb();
  const newClass = {
    id: id(category === 'Class' ? 'cls' : 'evt'),
    title: String(title).trim(),
    category,
    trainer: String(trainer).trim(),
    dayOfWeek,
    date,
    startTime,
    endTime,
    location: String(location).trim(),
    capacity: Number(capacity) || 20,
    description: String(description).trim(),
    enrolledUserIds: [],
  };

  db.classes.push(newClass);
  saveDb(db);
  return res.status(201).json({ classItem: newClass });
});

router.patch('/classes/:id', (req, res) => {
  const db = loadDb();
  const cls = db.classes.find((c) => c.id === req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });

  const fields = [
    'title',
    'category',
    'trainer',
    'dayOfWeek',
    'date',
    'startTime',
    'endTime',
    'location',
    'description',
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) cls[f] = req.body[f];
  }
  if (req.body.capacity !== undefined) cls.capacity = Number(req.body.capacity);

  saveDb(db);
  return res.json({ classItem: cls });
});

router.delete('/classes/:id', (req, res) => {
  const db = loadDb();
  const idx = db.classes.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Class not found' });
  db.classes.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.id });
});

// PAYMENTS & FEE REMINDERS
router.get('/payments', (req, res) => {
  const db = loadDb();
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const payments = db.payments
    .slice()
    .sort((a, b) => b.paidDate.localeCompare(a.paidDate))
    .map((p) => {
      const u = userMap.get(p.userId);
      return {
        ...p,
        memberName: u ? u.name : 'Unknown',
        memberEmail: u ? u.email : '',
      };
    });
  return res.json({ payments });
});

router.post('/payments', (req, res) => {
  const db = loadDb();
  const { userId, amount, plan, method = 'Card', note = '', extendDays } = req.body || {};
  const user = db.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'Member not found' });

  const today = toDateStr(new Date());
  const selectedPlan =
    db.settings.plans.find((p) => p.name === (plan || user.membershipPlan)) ||
    db.settings.plans[0];
  const daysToAdd = Number(extendDays || selectedPlan.durationDays || 30);

  // If current due date is in the future, extend from due date; if overdue, extend from today
  const baseDate = user.feeDueDate && user.feeDueDate > today ? user.feeDueDate : today;
  const nextDueDate = addDays(baseDate, daysToAdd);

  user.membershipPlan = selectedPlan.name;
  user.feeAmount = Number(amount ?? selectedPlan.price);
  user.lastPaidDate = today;
  user.feeDueDate = nextDueDate;
  if (user.status === 'pending' || user.status === 'paused') {
    user.status = 'active';
    user.inactiveSince = null;
  }

  const payment = {
    id: id('pay'),
    billNumber: `INV-${today.slice(0, 4)}-${String(db.payments.length + 101)}`,
    userId: user.id,
    amount: user.feeAmount,
    plan: user.membershipPlan,
    paidDate: today,
    nextDueDate,
    method,
    status: 'paid',
    note: String(note || 'Membership fee renewal').trim(),
    recordedBy: req.user.name,
  };

  db.payments.push(payment);

  // Mark old fee reminders for this user as read
  db.reminders.forEach((r) => {
    if (r.userId === user.id && (r.type === 'fee_due' || r.type === 'fee_overdue')) {
      r.read = true;
    }
  });

  saveDb(db);
  return res.status(201).json({ payment, member: sanitizeUser(user) });
});

router.post('/payments/:id/approve', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const bill = db.payments.find((p) => p.id === req.params.id);
  if (!bill) return res.status(404).json({ error: 'Payment bill not found' });

  const user = db.users.find((u) => u.id === bill.userId);
  if (!user) return res.status(404).json({ error: 'Member not found' });

  const selectedPlan =
    db.settings.plans.find((p) => p.name === (bill.plan || user.membershipPlan)) ||
    db.settings.plans[0];
  // Plan usage starts fresh from the date of approval (today)
  const nextDueDate = addDays(today, selectedPlan.durationDays || 30);

  user.membershipPlan = selectedPlan.name;
  user.feeAmount = Number(bill.amount || selectedPlan.price);
  user.status = 'active';
  user.inactiveSince = null;
  user.lastPaidDate = today;
  user.feeDueDate = nextDueDate;

  bill.status = 'paid';
  bill.paidDate = today;
  bill.nextDueDate = nextDueDate;
  bill.recordedBy = req.user.name;

  db.reminders.forEach((r) => {
    if (r.userId === user.id && (r.type === 'fee_due' || r.type === 'fee_overdue')) {
      r.read = true;
    }
  });

  db.reminders.push({
    id: id('rem'),
    userId: user.id,
    type: 'announcement',
    title: 'Payment Approved — Plan Active!',
    message: `Your ${selectedPlan.name} payment (Bill ${bill.billNumber || bill.id}, ₹${bill.amount}) was approved. Your plan usage starts today (${today}) and is valid until ${nextDueDate}.`,
    read: false,
    createdAt: new Date().toISOString(),
  });

  saveDb(db);
  return res.json({ bill, member: sanitizeUser(user) });
});

router.post('/reminders', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());
  const { target = 'due_and_overdue', userId, title, message } = req.body || {};

  let recipients = [];
  if (userId) {
    const u = db.users.find((m) => m.id === userId);
    if (u) recipients = [u];
  } else if (target === 'all') {
    recipients = db.users.filter((m) => m.role === 'member' && m.status === 'active');
  } else {
    recipients = db.users.filter((m) => {
      if (m.role !== 'member' || m.status !== 'active') return false;
      const f = getFeeStatus(m.feeDueDate, today);
      return f.status === 'overdue' || f.status === 'due_soon';
    });
  }

  const created = [];
  for (const u of recipients) {
    const f = getFeeStatus(u.feeDueDate, today);
    const remType =
      f.status === 'overdue'
        ? 'fee_overdue'
        : f.status === 'due_soon'
        ? 'fee_due'
        : 'announcement';

    const remTitle =
      title ||
      (f.status === 'overdue'
        ? 'Action Required: Membership Fee Overdue'
        : f.status === 'due_soon'
        ? `Fee Due in ${f.daysUntilDue} Days`
        : 'Gym Administration Notice');

    const remMessage =
      message ||
      `Hi ${u.name}, your ${u.membershipPlan} fee (₹${u.feeAmount}) due date is ${u.feeDueDate}. Please renew to keep uninterrupted access.`;

    const rem = {
      id: id('rem'),
      userId: u.id,
      type: remType,
      title: remTitle,
      message: remMessage,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.reminders.push(rem);
    created.push(rem);
  }

  saveDb(db);
  return res.status(201).json({ sentCount: created.length, reminders: created });
});

// SETTINGS
router.patch('/settings', (req, res) => {
  const db = loadDb();
  const allowed = [
    'gymName',
    'subtitle',
    'openHours',
    'address',
    'contactEmail',
    'contactPhone',
    'whatsappNumber',
    'googleMapsUrl',
    'instagramUrl',
    'youtubeUrl',
    'facebookUrl',
    'xUrl',
    'gstin',
    'announcement',
    'checkInCode',
    'inactiveRetentionDays',
    'lateThresholdMinutes',
    'earlyExitThresholdMinutes',
    'plans',
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === 'inactiveRetentionDays') {
        db.settings[key] = Math.max(1, Number(req.body[key]));
      } else if (key === 'lateThresholdMinutes' || key === 'earlyExitThresholdMinutes') {
        db.settings[key] = Math.min(180, Math.max(0, Number(req.body[key])));
      } else {
        db.settings[key] = req.body[key];
      }
    }
  }
  const purgedUsers = purgeExpiredInactiveData(db);
  saveDb(db);
  return res.json({ settings: db.settings, purgedUsers });
});

router.post('/purge-inactive', (req, res) => {
  const db = loadDb();
  const purgedUsers = purgeExpiredInactiveData(db);
  return res.json({ purgedUsers, retentionDays: Number(db.settings?.inactiveRetentionDays ?? 50) });
});

router.post('/rotate-qr', (req, res) => {
  const db = loadDb();
  const token = Math.random().toString(36).slice(2, 8).toUpperCase();
  db.settings.checkInCode = `FORGE-${token}`;
  saveDb(db);
  return res.json({ checkInCode: db.settings.checkInCode });
});

router.put('/calendar-day', (req, res) => {
  const db = loadDb();
  const { date, closed = false, openTime = '05:30', closeTime = '22:30', reason = '', clear = false } =
    req.body || {};
  if (!date) return res.status(400).json({ error: 'Date (YYYY-MM-DD) is required' });
  if (!db.settings.calendarOverrides) db.settings.calendarOverrides = {};

  if (clear) {
    delete db.settings.calendarOverrides[date];
  } else {
    db.settings.calendarOverrides[date] = {
      closed: Boolean(closed),
      openTime: closed ? '' : String(openTime || '05:30'),
      closeTime: closed ? '' : String(closeTime || '22:30'),
      reason: String(reason || '').trim(),
    };
  }
  saveDb(db);
  return res.json({ calendarOverrides: db.settings.calendarOverrides });
});

// ANONYMOUS COMPLAINTS BOX
router.get('/complaints', (req, res) => {
  const db = loadDb();
  return res.json({ complaints: db.complaints || [] });
});

router.patch('/complaints/:id', (req, res) => {
  const db = loadDb();
  const item = (db.complaints || []).find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Complaint not found' });
  const { status, adminNote } = req.body || {};
  if (status !== undefined) item.status = String(status);
  if (adminNote !== undefined) item.adminNote = String(adminNote);
  saveDb(db);
  return res.json({ complaint: item });
});

router.delete('/complaints/:id', (req, res) => {
  const db = loadDb();
  const idx = (db.complaints || []).findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Complaint not found' });
  db.complaints.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.id });
});

// PRIVATE MEMBER REVIEWS (ADMIN ONLY)
router.get('/member-reviews', (req, res) => {
  const db = loadDb();
  return res.json({ reviews: db.memberReviews || [] });
});

router.delete('/member-reviews/:id', (req, res) => {
  const db = loadDb();
  const idx = (db.memberReviews || []).findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Review not found' });
  db.memberReviews.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.id });
});

// IN-APP ADMIN QUERIES (FROM MEMBERS, TRAINERS & WORKERS)
router.get('/queries', (req, res) => {
  const db = loadDb();
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const queries = (db.adminQueries || [])
    .slice()
    .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))
    .map((q) => {
      const u = userMap.get(q.userId);
      return {
        ...q,
        userName: u ? u.name : 'Unknown User',
        userEmail: u ? u.email : '',
        userRole: u ? u.role : q.userRole || 'member',
        designation: u?.designation || '',
      };
    });
  return res.json({ queries });
});

router.post('/queries/:id/reply', (req, res) => {
  const db = loadDb();
  const query = (db.adminQueries || []).find((q) => q.id === req.params.id);
  if (!query) return res.status(404).json({ error: 'Query not found' });

  const { text, status } = req.body || {};
  const cleanText = String(text || '').trim();
  if (!cleanText) return res.status(400).json({ error: 'Reply text is required' });

  const nowIso = new Date().toISOString();
  query.messages.push({
    id: id('qmsg'),
    senderId: req.user.id,
    senderRole: 'admin',
    senderName: req.user.name || 'Gym Admin',
    text: cleanText.slice(0, 1000),
    createdAt: nowIso,
  });
  query.status = status || (query.status === 'open' ? 'in_progress' : query.status);
  query.updatedAt = nowIso;

  db.reminders.push({
    id: id('rem'),
    userId: query.userId,
    type: 'announcement',
    title: `Admin replied to your query: ${query.subject}`,
    message: cleanText.slice(0, 180),
    read: false,
    createdAt: nowIso,
  });

  saveDb(db);
  return res.json({ query });
});

router.patch('/queries/:id', (req, res) => {
  const db = loadDb();
  const query = (db.adminQueries || []).find((q) => q.id === req.params.id);
  if (!query) return res.status(404).json({ error: 'Query not found' });
  if (req.body?.status) query.status = String(req.body.status);
  query.updatedAt = new Date().toISOString();
  saveDb(db);
  return res.json({ query });
});

router.delete('/queries/:id', (req, res) => {
  const db = loadDb();
  const idx = (db.adminQueries || []).findIndex((q) => q.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Query not found' });
  db.adminQueries.splice(idx, 1);
  saveDb(db);
  return res.json({ deleted: req.params.id });
});

function isSafeImageUrl(url, allowEmpty = false) {
  const clean = String(url || '').trim();
  if (!clean) return allowEmpty;
  if (clean.startsWith('/images/')) return true;
  if (/^https?:\/\/.+/i.test(clean)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)) return true;
  return false;
}

// GYM PHOTO GALLERY
router.post('/gallery', (req, res) => {
  const db = loadDb();
  const { title, caption = '', url } = req.body || {};
  if (!title || !url) {
    return res.status(400).json({ error: 'Image title and image file/URL are required' });
  }
  if (!isSafeImageUrl(url, false)) {
    return res.status(400).json({ error: 'Invalid image URL or unsupported file format' });
  }
  if (!Array.isArray(db.settings.galleryImages)) db.settings.galleryImages = [];
  const item = {
    id: id('img'),
    title: String(title).trim(),
    caption: String(caption).trim(),
    url: String(url).trim(),
  };
  db.settings.galleryImages.push(item);
  saveDb(db);
  return res.status(201).json({ image: item, galleryImages: db.settings.galleryImages });
});

router.delete('/gallery/:id', (req, res) => {
  const db = loadDb();
  if (!Array.isArray(db.settings.galleryImages)) db.settings.galleryImages = [];
  const idx = db.settings.galleryImages.findIndex((g) => g.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Image not found' });
  db.settings.galleryImages.splice(idx, 1);
  saveDb(db);
  return res.json({ galleryImages: db.settings.galleryImages });
});

// TRAINERS & COACH PROFILES
router.post('/trainers', (req, res) => {
  const db = loadDb();
  const {
    name,
    designation,
    specialty = '',
    experience = '',
    bio = '',
    photoUrl = '',
  } = req.body || {};
  if (!name || !designation) {
    return res.status(400).json({ error: 'Trainer name and designation are required' });
  }
  if (!isSafeImageUrl(photoUrl, true)) {
    return res.status(400).json({ error: 'Invalid trainer photo URL or unsupported image format' });
  }
  if (!Array.isArray(db.settings.trainers)) db.settings.trainers = [];
  const item = {
    id: id('trn'),
    name: String(name).trim(),
    designation: String(designation).trim(),
    specialty: String(specialty).trim(),
    experience: String(experience).trim(),
    bio: String(bio).trim(),
    photoUrl: String(photoUrl).trim(),
  };
  db.settings.trainers.push(item);
  saveDb(db);
  return res.status(201).json({ trainer: item, trainers: db.settings.trainers });
});

router.patch('/trainers/:id', (req, res) => {
  const db = loadDb();
  if (!Array.isArray(db.settings.trainers)) db.settings.trainers = [];
  const item = db.settings.trainers.find((t) => t.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Trainer not found' });
  if (req.body.photoUrl !== undefined && !isSafeImageUrl(req.body.photoUrl, true)) {
    return res.status(400).json({ error: 'Invalid trainer photo URL or unsupported image format' });
  }
  const fields = ['name', 'designation', 'specialty', 'experience', 'bio', 'photoUrl'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      item[f] = String(req.body[f]).trim();
    }
  });
  saveDb(db);
  return res.json({ trainer: item, trainers: db.settings.trainers });
});

router.delete('/trainers/:id', (req, res) => {
  const db = loadDb();
  if (!Array.isArray(db.settings.trainers)) db.settings.trainers = [];
  const idx = db.settings.trainers.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Trainer not found' });
  db.settings.trainers.splice(idx, 1);
  saveDb(db);
  return res.json({ trainers: db.settings.trainers });
});

module.exports = router;
