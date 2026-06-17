import { DEFAULT_GOALS, getDayEntry, getEntries, todayKey } from "./storage.js";

export const MEDICAL_DISCLAIMER =
  "HealMate offers general wellness support, not medical advice. It is not a doctor and cannot diagnose, treat, or replace care from a qualified healthcare professional.";

export function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

export function percent(value, target) {
  if (!target) return 0;
  return Math.round(clamp((value / target) * 100));
}

export function calculateHealthScore(entry = getDayEntry(), goals = DEFAULT_GOALS) {
  const waterProgress = clamp(entry.water / goals.water_goal, 0, 1);
  const sleepProgress = clamp(entry.sleep / goals.sleep_goal, 0, 1);
  const activityProgress = clamp(entry.steps / goals.steps_goal, 0, 1);
  const workoutProgress = clamp((entry.workout || 0) / (goals.workout_goal || 30), 0, 1);
  const goalCompletion = (waterProgress + sleepProgress + activityProgress + workoutProgress) / 4;
  const sleepQuality = clamp(entry.sleepQuality || 0) / 100;
  const consistency = calculateStreak(goals) >= 3 ? 1 : calculateStreak(goals) / 3;

  return Math.round(
    waterProgress * 24 +
      sleepProgress * 18 +
      sleepQuality * 14 +
      activityProgress * 20 +
      workoutProgress * 8 +
      goalCompletion * 8 +
      consistency * 8
  );
}

export function getDateRange(days = 7, end = new Date()) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - (days - index - 1));
    return todayKey(date);
  });
}

export function getTrendData(days = 7, goals = DEFAULT_GOALS) {
  const entries = getEntries();
  return getDateRange(days).map((date) => {
    const entry = entries[date] || getDayEntry(date);
    return {
      date,
      day: new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }),
      water: entry.water,
      sleep: entry.sleep,
      steps: entry.steps,
      calories: entry.calories,
      score: calculateHealthScore(entry, goals),
    };
  });
}

export function getGoalCompletion(entry, goals) {
  const water = percent(entry.water, goals.water_goal);
  const sleep = percent(entry.sleep, goals.sleep_goal);
  const activity = percent(entry.steps, goals.steps_goal);
  const workout = percent(entry.workout, goals.workout_goal || 30);

  return {
    water,
    sleep,
    activity,
    workout,
    overall: Math.round((water + sleep + activity + workout) / 4),
  };
}

export function getBadges(entry, goals, streak) {
  const badges = [];
  if (entry.water >= goals.water_goal) badges.push({ title: "Hydration Hero", detail: "Water goal reached. Small habits. Big results." });
  if (entry.sleep >= goals.sleep_goal && entry.sleepQuality >= 75) badges.push({ title: "Rest Protector", detail: "Sleep target and quality reached." });
  if (entry.steps >= goals.steps_goal) badges.push({ title: "Step Champion", detail: "Daily steps target reached. Every step forward matters." });
  if ((entry.workout || 0) >= goals.workout_goal) badges.push({ title: "Movement Win", detail: "Exercise minutes completed." });
  if (streak >= 3) badges.push({ title: "Streak Builder", detail: `${streak} days of steady progress.` });
  if (badges.length === 0) badges.push({ title: "First Win Pending", detail: "Complete one goal to unlock a celebration." });
  return badges;
}

export function calculateStreak(goals = DEFAULT_GOALS) {
  const entries = getEntries();
  let streak = 0;
  const dates = getDateRange(30).reverse();

  for (const date of dates) {
    const entry = entries[date];
    if (!entry) break;
    const completion = getGoalCompletion(entry, goals);
    if (completion.overall < 75) break;
    streak += 1;
  }

  return streak;
}

export function getInsights(entry, goals) {
  const insights = [];
  const score = calculateHealthScore(entry, goals);

  if (entry.water < goals.water_goal) {
    insights.push(`You are ${goals.water_goal - entry.water} ml short of today's hydration target. Try one glass now, then let HealMate Mate keep the pace gentle.`);
  }
  if (entry.sleep < goals.sleep_goal) {
    insights.push(`Your sleep is ${Math.max(goals.sleep_goal - entry.sleep, 0).toFixed(1)} hours below target. A calm wind-down routine can make tomorrow feel lighter.`);
  }
  if (entry.steps < goals.steps_goal) {
    insights.push(`A short walk can close the activity gap. You have ${goals.steps_goal - entry.steps} steps left for the day, and every step forward matters.`);
  }
  if (score >= 85) {
    insights.push("Strong day so far. Celebrate the rhythm and keep it steady.");
  }

  if (insights.length === 0) insights.push("Glad you're here. Your basics are in a good place today, so choose one tiny habit to protect.");

  insights.push(MEDICAL_DISCLAIMER);
  return insights;
}

export function coachResponse(prompt, entry, goals) {
  const text = prompt.toLowerCase();
  const insights = getInsights(entry, goals);

  if (text.includes("score")) {
    return `Your HealMate score is ${calculateHealthScore(entry, goals)}/100. It blends hydration, sleep, activity, exercise minutes, goal completion, and consistency. ${MEDICAL_DISCLAIMER}`;
  }
  if (text.includes("water") || text.includes("drink")) {
    return `Aim for ${goals.water_goal} ml today. You have logged ${entry.water} ml, so a steady refill plan is kinder than catching up all at once. ${MEDICAL_DISCLAIMER}`;
  }
  if (text.includes("sleep") || text.includes("tired")) {
    return `Your sleep target is ${goals.sleep_goal} hours. Dim screens, reduce late caffeine, and keep a consistent bedtime when possible. ${MEDICAL_DISCLAIMER}`;
  }
  if (text.includes("activity") || text.includes("exercise") || text.includes("steps")) {
    return `Your activity target is ${goals.steps_goal} steps and ${goals.workout_goal} workout minutes. A walk, mobility routine, or light workout can help. ${MEDICAL_DISCLAIMER}`;
  }

  return `${insights.slice(0, 2).join(" ")} ${MEDICAL_DISCLAIMER}`;
}
