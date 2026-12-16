function computeMemberBadges(user, streaks, allWorkoutLogs = []) {
  const userLogs = allWorkoutLogs.filter((l) => l.userId === user.id);
  const totalCalories = userLogs.reduce((s, l) => s + Number(l.calories || 0), 0);
  const prs = user.personalRecords || {};
  const badges = [];

  if ((streaks?.longestStreak || 0) >= 7) {
    badges.push({ id: 'streak_7', label: '7-Day Iron Streak', icon: 'flame' });
  }
  if ((streaks?.longestStreak || 0) >= 30) {
    badges.push({ id: 'streak_30', label: '30-Day Club', icon: 'trophy' });
  }
  if ((streaks?.totalCheckIns || 0) >= 15) {
    badges.push({ id: 'sessions_15', label: '15+ Sessions', icon: 'check' });
  }
  if (totalCalories >= 1000) {
    badges.push({ id: 'kcal_1000', label: '1,000+ kcal Torched', icon: 'zap' });
  }
  if (totalCalories >= 5000) {
    badges.push({ id: 'kcal_5000', label: '5,000+ kcal Club', icon: 'zap' });
  }
  if (Number(prs.squatKg || 0) >= 100) {
    badges.push({ id: 'squat_100', label: '100 kg Squat Club', icon: 'dumbbell' });
  }
  if (Number(prs.deadliftKg || 0) >= 140) {
    badges.push({ id: 'deadlift_140', label: '140 kg Deadlift Club', icon: 'dumbbell' });
  }

  return badges;
}

module.exports = { computeMemberBadges };
