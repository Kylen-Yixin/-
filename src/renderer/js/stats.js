async function initStats() {
  await refreshStats();
}

async function refreshStats() {
  try {
    const todayStats = await window.pomodoroAPI.getTodayStats();
    const weekStats = await window.pomodoroAPI.getWeekStats();

    dom.todayCount.textContent = todayStats.length;

    const workCount = weekStats.filter((s) => s.type === 'work').length;
    dom.weekCount.textContent = workCount;

    // Calculate streak
    const streak = await calculateStreak();
    dom.streakCount.textContent = streak;
  } catch (e) {
    // Stats not critical
  }
}

async function calculateStreak() {
  try {
    const allStats = [];
    // We can get a rough streak by checking completed dates
    const weekStats = await window.pomodoroAPI.getWeekStats();
    const workSessions = weekStats.filter((s) => s.type === 'work');

    if (workSessions.length === 0) return 0;

    const days = new Set();
    workSessions.forEach((s) => {
      days.add(new Date(s.completedAt).toDateString());
    });

    // Count consecutive days going back from today
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      if (days.has(d.toDateString())) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return streak;
  } catch {
    return 0;
  }
}
