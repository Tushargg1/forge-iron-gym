const express = require('express');
const { loadDb, saveDb } = require('../db');
const { verifyToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { computeStreaks, toDateStr } = require('../utils/streaks');
const { enrichTrainerCards } = require('../utils/trainerMetrics');
const { computeMemberBadges } = require('../utils/badges');

const router = express.Router();

const reviewRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Too many review submissions. Please wait a few minutes before sending another.',
});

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
        badges: computeMemberBadges(u, db),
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

  const clubReviews = [
    {
      id: 'rev_1',
      author: 'Aarav Mehta',
      badge: 'Quarterly Performance · 11d Streak',
      rating: 5,
      quote:
        'Scanning the reception QR and seeing my Push/Pull/Legs split update with calorie burn keeps me consistent even on busy workdays in Indiranagar.',
      verified: true,
    },
    {
      id: 'rev_2',
      author: 'Ananya Sharma',
      badge: 'Annual Elite · 19d Streak',
      rating: 5,
      quote:
        'Calibrated plates, Olympic platforms, and real coaching. The Sunday snatch clinics added 12 kg to my overhead squat in two months.',
      verified: true,
    },
    {
      id: 'rev_3',
      author: 'Meera Iyer',
      badge: 'Personal Coaching · 14d Streak',
      rating: 5,
      quote:
        'Zero crowded commercial gym chaos. Coaches track our form, and having in-app trainer chat without sharing phone numbers feels super professional.',
      verified: true,
    },
    {
      id: 'rev_4',
      author: 'Zara Kapoor',
      badge: 'Quarterly Performance · 9d Streak',
      rating: 5,
      quote:
        'The Indian diet & protein tracker paired with 1-on-1 PT slots made hitting 110g protein daily effortless.',
      verified: true,
    },
    {
      id: 'rev_5',
      author: 'Priya Nair',
      badge: 'Annual Elite · 8d Streak',
      rating: 5,
      quote:
        'Cleanest locker rooms, great ventilation, and transparent GST billing right inside the portal.',
      verified: true,
    },
    {
      id: 'rev_6',
      author: 'Rohan Kulkarni',
      badge: 'Monthly Iron · Combat Studio',
      rating: 5,
      quote:
        'Thursday evening boxing conditioning and turf sleds with Coach Arjun are easily the best workout hour in Bengaluru.',
      verified: true,
    },
    {
      id: 'rev_7',
      author: 'Kabir Malhotra',
      badge: 'Annual Elite · 22d Streak',
      rating: 5,
      quote:
        'Having my custom 5-day split, calorie burn, and trainer feedback in one portal means zero guesswork when I walk onto the floor.',
      verified: true,
    },
    {
      id: 'rev_8',
      author: 'Devika Menon',
      badge: 'Quarterly Performance · 16d Streak',
      rating: 5,
      quote:
        'Morning mobility & breathwork sessions with Coach Neha fixed my shoulder stiffness and improved my overhead press.',
      verified: true,
    },
  ];

  return res.json({
    settings: {
      ...publicSettings,
      trainers: enrichedTrainers,
    },
    classes: classesPreview,
    leaderboardPreview,
    reviews: clubReviews,
    stats: {
      activeMembers: db.users.filter((u) => u.role === 'member' && u.status === 'active').length,
      weeklyClasses: db.classes.length,
    },
  });
});

// Private review submission: active members only, visible only to admin
router.post('/reviews', reviewRateLimit, (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const db = loadDb();

  let currentUser = null;
  if (token) {
    try {
      const payload = verifyToken(token);
      currentUser = db.users.find((u) => u.id === payload.id) || null;
    } catch {
      currentUser = null;
    }
  }

  if (!currentUser || currentUser.role !== 'member' || currentUser.status !== 'active') {
    return res.status(403).json({
      error: 'You must have an active membership for reviewing. Only active members can send reviews.',
    });
  }

  const { rating, comment } = req.body || {};
  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const cleanComment = String(comment || '').trim();
  if (!cleanComment) {
    return res.status(400).json({ error: 'Please write your review before submitting.' });
  }

  if (!Array.isArray(db.memberReviews)) db.memberReviews = [];
  const entry = {
    id: `mrev_${Date.now()}`,
    userId: currentUser.id,
    authorName: currentUser.name,
    authorEmail: currentUser.email,
    planName: currentUser.membershipPlan || currentUser.planName || 'Active Member',
    rating: numericRating,
    comment: cleanComment,
    createdAt: new Date().toISOString(),
  };
  db.memberReviews.unshift(entry);
  saveDb(db);

  return res.status(201).json({
    ok: true,
    message: 'Thank you! Your review has been sent privately to the club admin.',
  });
});

module.exports = router;
