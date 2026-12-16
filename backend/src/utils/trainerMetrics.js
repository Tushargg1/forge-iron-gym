const { addDays, computeStreaks, toDateStr } = require('./streaks');
const { getTrainerAwardedBadges } = require('./badges');

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function parseSingleTimeToMinutes(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toUpperCase();
  const match = s.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return null;
  let hh = Number(match[1]);
  const mm = Number(match[2]);
  const ampm = match[3];
  if (ampm === 'PM' && hh < 12) hh += 12;
  if (ampm === 'AM' && hh === 12) hh = 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function parseShiftTiming(shiftTiming) {
  const fallback = {
    startMinutes: 360, // 06:00 AM
    endMinutes: 840,   // 02:00 PM
    startLabel: '06:00 AM',
    endLabel: '02:00 PM',
  };
  if (!shiftTiming || typeof shiftTiming !== 'string') return fallback;
  const parts = shiftTiming.split(/–|-|to/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return fallback;
  const startMinutes = parseSingleTimeToMinutes(parts[0]);
  const endMinutes = parseSingleTimeToMinutes(parts[1]);
  if (startMinutes === null || endMinutes === null) return fallback;
  return {
    startMinutes,
    endMinutes,
    startLabel: parts[0],
    endLabel: parts[1],
  };
}

function getIstNowParts(nowDate = new Date()) {
  const istDate = new Date(nowDate.getTime() + 330 * 60000);
  const minutesOfDay = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
  const dayName = DAY_NAMES[istDate.getUTCDay()];
  const dateStr = istDate.toISOString().slice(0, 10);
  return { minutesOfDay, dayName, dateStr };
}

function getIstMinutesFromIso(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const ist = new Date(d.getTime() + 330 * 60000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

function getActiveMemberRatingSummary(db, trainerCardId, trainerName) {
  if (!db) {
    return {
      averageRating: null,
      ratingCount: 0,
      memberScorePercent: null,
      anonymousFeedback: [],
    };
  }
  const activeMemberIds = new Set(
    (db.users || [])
      .filter((u) => u.role === 'member' && u.status === 'active')
      .map((u) => u.id)
  );
  const firstName = String(trainerName || '').split(' ')[0].toLowerCase();
  const matchingCardIds = new Set(
    (db.settings?.trainers || [])
      .filter(
        (t) =>
          t.id === trainerCardId ||
          (firstName && String(t.name || '').toLowerCase().includes(firstName))
      )
      .map((t) => t.id)
  );
  if (trainerCardId) matchingCardIds.add(trainerCardId);

  const validRatings = (db.trainerRatings || []).filter(
    (r) => matchingCardIds.has(r.trainerId) && activeMemberIds.has(r.memberId)
  );

  if (validRatings.length === 0) {
    return {
      averageRating: null,
      ratingCount: 0,
      memberScorePercent: null,
      anonymousFeedback: [],
    };
  }

  const avg =
    validRatings.reduce((s, r) => s + Number(r.rating || 0), 0) / validRatings.length;
  const averageRating = Math.round(avg * 10) / 10;
  const memberScorePercent = Math.round((avg / 5) * 100);
  // Strictly strip memberId so ratings & comments remain 100% anonymous
  const anonymousFeedback = validRatings
    .filter((r) => r.comment)
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 6)
    .map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      updatedAt: r.updatedAt,
    }));

  return {
    averageRating,
    ratingCount: validRatings.length,
    memberScorePercent,
    anonymousFeedback,
  };
}

function evaluateTrainerMetrics(
  user,
  allAttendance,
  allClasses,
  todayStr = toDateStr(new Date()),
  db = null
) {
  const userAttendance = (allAttendance || [])
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const streaks = computeStreaks(userAttendance.map((a) => a.date), todayStr);
  const shift = parseShiftTiming(user.shiftTiming);
  const lateGrace = Number(db?.settings?.lateThresholdMinutes ?? 15);
  const { minutesOfDay: nowIstMin, dayName: todayDayName } = getIstNowParts();

  const thirtyDaysAgo = addDays(todayStr, -29);
  const recent30 = userAttendance.filter((a) => a.date >= thirtyDaysAgo && a.date <= todayStr);

  // 1. Punctuality (max 35) — uses Admin-configured late threshold
  let onTimeCount = 0;
  recent30.forEach((a) => {
    const entryMin = getIstMinutesFromIso(a.checkInTime);
    if (entryMin !== null && entryMin <= shift.startMinutes + lateGrace) {
      onTimeCount += 1;
    }
  });
  const punctualityRate = recent30.length > 0 ? onTimeCount / recent30.length : 0;
  const punctualityScore = Math.round(punctualityRate * 35);

  // 2. Consistency & Attendance Streak (max 30)
  const consistencyScore = Math.min(
    30,
    Math.round((Math.min(22, streaks.last30Days) / 22) * 24) + Math.min(6, Math.floor(streaks.currentStreak / 2))
  );

  // 3. Complete Entry & Exit Compliance (max 20)
  const exitedCount = recent30.filter((a) => Boolean(a.checkOutTime)).length;
  const exitRate = recent30.length > 0 ? exitedCount / recent30.length : 0;
  const exitComplianceScore = Math.round(exitRate * 20);

  // 4. Class Delivery & Engagement (max 15)
  const firstName = String(user.name || '').split(' ')[0].toLowerCase();
  const assignedClasses = (allClasses || []).filter((c) =>
    firstName && String(c.trainer || '').toLowerCase().includes(firstName)
  );
  let classDeliveryScore = 10;
  if (assignedClasses.length > 0) {
    const avgFill =
      assignedClasses.reduce(
        (sum, c) => sum + Math.min(1, (c.enrolledUserIds?.length || 0) / Math.max(1, c.capacity || 1)),
        0
      ) / assignedClasses.length;
    classDeliveryScore = Math.min(15, 9 + Math.round(avgFill * 6));
  } else if (user.role === 'worker') {
    classDeliveryScore = recent30.length >= 8 ? 14 : Math.round((recent30.length / 8) * 14);
  }

  const totalScore = Math.min(
    100,
    punctualityScore + consistencyScore + exitComplianceScore + classDeliveryScore
  );

  const tier =
    totalScore >= 90
      ? 'Elite'
      : totalScore >= 75
      ? 'Strong'
      : totalScore >= 55
      ? 'Fair'
      : 'Needs Review';

  // Live Timing Alerts for Today
  const todayRecord = userAttendance.find((a) => a.date === todayStr) || null;
  const alerts = [];

  if (!todayRecord) {
    if (nowIstMin > shift.startMinutes + 15 && nowIstMin <= shift.endMinutes) {
      const lateBy = nowIstMin - shift.startMinutes;
      alerts.push({
        id: `alt_late_${user.id}`,
        severity: 'danger',
        type: 'late_entry',
        title: `Entry Missed (${lateBy}m past shift start)`,
        message: `Shift started at ${shift.startLabel}. QR Entry attendance not marked yet.`,
      });
    } else if (nowIstMin >= shift.startMinutes - 30 && nowIstMin <= shift.startMinutes + 15) {
      alerts.push({
        id: `alt_start_${user.id}`,
        severity: 'warn',
        type: 'shift_starting',
        title: `Shift Window Active (${shift.startLabel})`,
        message: 'Scan front-desk QR to log on-time Entry attendance.',
      });
    } else if (nowIstMin > shift.endMinutes) {
      alerts.push({
        id: `alt_absent_${user.id}`,
        severity: 'warn',
        type: 'missed_shift',
        title: 'No Entry Logged Today',
        message: `Scheduled shift (${shift.startLabel} – ${shift.endLabel}) has no QR entry record today.`,
      });
    }
  } else {
    const entryMin = getIstMinutesFromIso(todayRecord.checkInTime);
    if (entryMin !== null && entryMin > shift.startMinutes + 15) {
      alerts.push({
        id: `alt_arrived_late_${user.id}`,
        severity: 'warn',
        type: 'arrived_late',
        title: `Late Arrival (+${entryMin - shift.startMinutes}m)`,
        message: `Checked in after scheduled ${shift.startLabel} start time.`,
      });
    }
    if (!todayRecord.checkOutTime && nowIstMin > shift.endMinutes + 15) {
      alerts.push({
        id: `alt_exit_${user.id}`,
        severity: 'danger',
        type: 'exit_pending',
        title: 'Shift Ended — Exit Scan Pending',
        message: `Shift ended at ${shift.endLabel}. Scan reception QR to mark Exit.`,
      });
    }
  }

  // Upcoming / Today's Class Timing Alerts
  const todayClasses = assignedClasses.filter(
    (c) =>
      String(c.dayOfWeek || '').toLowerCase() === todayDayName.toLowerCase() ||
      c.date === todayStr
  );
  todayClasses.forEach((cls) => {
    const cEnd = parseSingleTimeToMinutes(cls.endTime);
    if (cEnd === null || nowIstMin <= cEnd) {
      alerts.push({
        id: `alt_cls_${cls.id}`,
        severity: 'accent',
        type: 'upcoming_class',
        title: `Today's Session: ${cls.title}`,
        message: `${cls.startTime}–${cls.endTime} at ${cls.location} (${cls.enrolledUserIds?.length || 0}/${cls.capacity} booked).`,
      });
    }
  });

  const memberRating = getActiveMemberRatingSummary(db, null, user.name);

  return {
    shift,
    streaks,
    todayRecord,
    alerts,
    memberRating,
    score: {
      total: totalScore,
      tier,
      punctualityPercent: Math.round(punctualityRate * 100),
      exitCompliancePercent: Math.round(exitRate * 100),
      breakdown: {
        punctuality: punctualityScore,
        consistency: consistencyScore,
        exitCompliance: exitComplianceScore,
        classDelivery: classDeliveryScore,
      },
    },
  };
}

function enrichTrainerCards(db, todayStr = toDateStr(new Date())) {
  return (db.settings.trainers || []).map((t) => {
    const firstName = String(t.name || '').split(' ')[0].toLowerCase();
    const matchedUser =
      db.users.find(
        (u) => u.role === 'trainer' && firstName && u.name.toLowerCase().includes(firstName)
      ) ||
      db.users.find(
        (u) => u.role === 'admin' && firstName && u.name.toLowerCase().includes(firstName)
      );
    const metrics = matchedUser
      ? evaluateTrainerMetrics(matchedUser, db.attendance, db.classes, todayStr, db)
      : null;
    const memberRating = getActiveMemberRatingSummary(db, t.id, t.name);
    const awardedBadges = matchedUser ? getTrainerAwardedBadges(matchedUser.id, db) : [];
    return {
      ...t,
      trainerUserId: matchedUser?.id || null,
      shiftTiming: matchedUser?.shiftTiming || t.shiftTiming || '06:00 AM – 02:00 PM',
      trainerScore: metrics?.score?.total ?? 92,
      trainerTier: metrics?.score?.tier ?? 'Elite',
      memberRating,
      awardedBadgesCount: awardedBadges.length,
      awardedBadges,
    };
  });
}

module.exports = {
  parseShiftTiming,
  getIstMinutesFromIso,
  evaluateTrainerMetrics,
  enrichTrainerCards,
};
