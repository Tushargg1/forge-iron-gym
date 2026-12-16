const BADGE_CATALOG = [
  { id: 'streak_7', label: '7-Day Iron Streak', icon: 'flame' },
  { id: 'streak_30', label: '30-Day Club', icon: 'trophy' },
  { id: 'sessions_15', label: '15+ Sessions', icon: 'check' },
  { id: 'kcal_1000', label: '1,000+ kcal Torched', icon: 'zap' },
  { id: 'kcal_5000', label: '5,000+ kcal Club', icon: 'zap' },
  { id: 'squat_100', label: '100 kg Squat Club', icon: 'dumbbell' },
  { id: 'deadlift_140', label: '140 kg Deadlift Club', icon: 'dumbbell' },
  { id: 'bench_100', label: '100 kg Bench Club', icon: 'dumbbell' },
  { id: 'iron_form', label: "Coach's Iron Form", icon: 'award' },
];

function getActiveTrainerMap(db) {
  const map = new Map();
  (db?.users || []).forEach((u) => {
    if (u.role === 'trainer' && u.status === 'active') {
      map.set(u.id, u);
    }
  });
  return map;
}

function computeMemberBadges(user, dbOrStreaks, legacyWorkoutLogs, maybeDb) {
  // Support both computeMemberBadges(user, db) and legacy computeMemberBadges(user, streaks, logs, db)
  const db =
    maybeDb ||
    (dbOrStreaks && Array.isArray(dbOrStreaks.users) ? dbOrStreaks : null);

  if (!db || !user) return [];

  const activeTrainers = getActiveTrainerMap(db);
  if (activeTrainers.size === 0) return [];

  return (db.memberBadges || [])
    .filter((b) => b.memberId === user.id && activeTrainers.has(b.trainerId))
    .sort((a, b) => String(b.awardedAt || b.awardedDate || '').localeCompare(String(a.awardedAt || a.awardedDate || '')))
    .map((b) => {
      const trainer = activeTrainers.get(b.trainerId);
      return {
        id: b.id,
        badgeId: b.badgeId || b.id,
        label: b.label,
        icon: b.icon || 'award',
        trainerId: b.trainerId,
        trainerName: trainer ? trainer.name : b.trainerName,
        note: b.note || '',
        awardedDate: b.awardedDate || String(b.awardedAt || '').slice(0, 10),
        awardedAt: b.awardedAt || '',
      };
    });
}

function getTrainerAwardedBadges(trainerId, db) {
  if (!db || !trainerId) return [];
  const trainer = (db.users || []).find(
    (u) => u.id === trainerId && u.role === 'trainer' && u.status === 'active'
  );
  if (!trainer) return [];

  const memberMap = new Map((db.users || []).map((u) => [u.id, u]));
  return (db.memberBadges || [])
    .filter((b) => b.trainerId === trainerId)
    .sort((a, b) => String(b.awardedAt || b.awardedDate || '').localeCompare(String(a.awardedAt || a.awardedDate || '')))
    .map((b) => {
      const member = memberMap.get(b.memberId);
      return {
        id: b.id,
        badgeId: b.badgeId || b.id,
        label: b.label,
        icon: b.icon || 'award',
        memberId: b.memberId,
        memberName: member ? member.name : b.memberName || 'Member',
        trainerId: trainer.id,
        trainerName: trainer.name,
        note: b.note || '',
        awardedDate: b.awardedDate || String(b.awardedAt || '').slice(0, 10),
        awardedAt: b.awardedAt || '',
      };
    });
}

module.exports = {
  BADGE_CATALOG,
  getActiveTrainerMap,
  computeMemberBadges,
  getTrainerAwardedBadges,
};
