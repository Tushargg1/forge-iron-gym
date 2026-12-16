const express = require('express');
const { loadDb } = require('../db');
const { computeStreaks, toDateStr } = require('../utils/streaks');
const { enrichTrainerCards } = require('../utils/trainerMetrics');
const { computeMemberBadges } = require('../utils/badges');

const router = express.Router();

router.get('/overview', (req, res) => {
  const db = loadDb();
  const today = toDateStr(new Date());

  const leaderboardPreview = db.users
    .filter((u) => u.role === 'member' && u.status === 'active')
    .map((u) => {
      const dates = db.attendance.filter((a) => a.userId === u.id).map((a) => a.date);
      const stats = computeStreaks(dates, today);
      return {
        id: u.id,
        name: u.name,
        avatarColor: u.avatarColor,
        goal: u.goal,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        totalCheckIns: stats.totalCheckIns,
        badges: computeMemberBadges(u, stats, db.workoutLogs || []),
      };
    })
    .sort((a, b) => b.currentStreak - a.currentStreak || b.totalCheckIns - a.totalCheckIns)
    .slice(0, 5);

  const classesPreview = db.classes.map((c) => ({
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
    description: c.description,
  }));

  const enrichedTrainers = enrichTrainerCards(db, today);
  const { checkInCode, ...publicSettings } = db.settings;

  return res.json({
    settings: {
      ...publicSettings,
      trainers: enrichedTrainers,
    },
    classes: classesPreview,
    leaderboardPreview,
    stats: {
      activeMembers: db.users.filter((u) => u.role === 'member' && u.status === 'active').length,
      weeklyClasses: db.classes.length,
    },
  });
});

module.exports = router;
