import { persistPreference } from "./nativeCapabilities.js";

const STORAGE_PREFIX = "healmate";

export const DEFAULT_GOALS = {
  water_goal: 3000,
  sleep_goal: 8,
  steps_goal: 10000,
  workout_goal: 30,
};

export const DEFAULT_REMINDERS = {
  water_interval_minutes: 120,
  water_reminders_enabled: true,
  sleep_time: "22:30",
  sleep_reminders_enabled: true,
  activity_interval_minutes: 180,
  activity_reminders_enabled: true,
  breakfast_time: "08:00",
  lunch_time: "13:00",
  dinner_time: "19:00",
  meal_reminders_enabled: true,
  medicine_times: ["08:00", "20:00"],
  medicine_name: "",
  medicine_reminders_enabled: false,
  goal_check_time: "20:00",
  voice_reminders_enabled: true,
  morning_briefing_enabled: true,
};

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────
// CORE READ / WRITE
// ─────────────────────────────────────────────

function hasLocalStorage() {
  try {
    const testKey = `${STORAGE_PREFIX}:__test__`;
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function readJson(key, fallback) {
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}:${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (!hasLocalStorage()) return;
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(`${STORAGE_PREFIX}:${key}`, serialized);
    void persistPreference(`${STORAGE_PREFIX}:${key}`, serialized);
  } catch (error) {
    // localStorage can throw if storage is full (common on low-end Android)
    if (error?.name === "QuotaExceededError") {
      pruneOldEntries();
      try {
        localStorage.setItem(`${STORAGE_PREFIX}:${key}`, JSON.stringify(value));
      } catch {
        console.warn("[HealMate storage] Storage full even after pruning. Data not saved.");
      }
    }
  }
}

/**
 * Removes daily entries older than 90 days to free up storage space.
 * Called automatically when localStorage is full.
 */
function pruneOldEntries() {
  try {
    const entries = readJson("entries", {});
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffKey = todayKey(cutoff);
    const pruned = Object.fromEntries(
      Object.entries(entries).filter(([key]) => key >= cutoffKey)
    );
    localStorage.setItem(`${STORAGE_PREFIX}:entries`, JSON.stringify(pruned));
  } catch {
    // If even this fails, leave storage as-is
  }
}

// ─────────────────────────────────────────────
// SESSION
// ─────────────────────────────────────────────

export function getSession() {
  if (!hasLocalStorage()) {
    return {
      token: null,
      userId: null,
      username: "Friend",
    };
  }

  return {
    token: localStorage.getItem("healmate:access_token"),
    userId: Number(localStorage.getItem("healmate:user_id")) || null,
    username: localStorage.getItem("healmate:username") || "Friend",
  };
}

export function saveSession({ access_token, user_id, username }) {
  if (!hasLocalStorage()) return;
  localStorage.setItem("healmate:access_token", access_token);
  localStorage.setItem("healmate:user_id", user_id);
  localStorage.setItem("healmate:username", username);
  void persistPreference("healmate:access_token", access_token);
  void persistPreference("healmate:user_id", String(user_id));
  void persistPreference("healmate:username", username);
}

export function clearSession() {
  if (!hasLocalStorage()) return;
  localStorage.removeItem("healmate:access_token");
  localStorage.removeItem("healmate:user_id");
  localStorage.removeItem("healmate:username");
}

// ─────────────────────────────────────────────
// GOALS
// ─────────────────────────────────────────────

export function getGoals() {
  return { ...DEFAULT_GOALS, ...readJson("goals", {}) };
}

export function saveGoals(goals) {
  writeJson("goals", { ...DEFAULT_GOALS, ...goals });
}

// ─────────────────────────────────────────────
// REMINDERS
// ─────────────────────────────────────────────

export function getReminders() {
  return { ...DEFAULT_REMINDERS, ...readJson("reminders", {}) };
}

export function saveReminders(reminders) {
  writeJson("reminders", { ...DEFAULT_REMINDERS, ...reminders });
}

// ─────────────────────────────────────────────
// DAILY ENTRIES
// ─────────────────────────────────────────────

export function getEntries() {
  return readJson("entries", {});
}

export function saveEntries(entries) {
  writeJson("entries", entries);
}

export function getDayEntry(day = todayKey()) {
  const entries = getEntries();
  return entries[day] || {
    date: day,
    water: 0,
    sleep: 0,
    sleepQuality: 75,
    steps: 0,
    workout: 0,
    calories: 0,
  };
}

export function updateDayEntry(day, patch) {
  const entries = getEntries();
  const next = { ...getDayEntry(day), ...patch, date: day };
  entries[day] = next;
  saveEntries(entries);
  return next;
}

// ─────────────────────────────────────────────
// OFFLINE QUEUE
// ─────────────────────────────────────────────

export function getOfflineQueue() {
  return readJson("offlineQueue", []);
}

export function saveOfflineQueue(queue) {
  writeJson("offlineQueue", queue);
}

// ─────────────────────────────────────────────
// MILESTONES
// ─────────────────────────────────────────────

export function getMilestones() {
  return readJson("milestones", {});
}

export function saveMilestone(key, value = new Date().toISOString()) {
  writeJson("milestones", { ...getMilestones(), [key]: value });
}

// ─────────────────────────────────────────────
// STORAGE HEALTH CHECK
// ─────────────────────────────────────────────

/**
 * Returns an estimate of how much localStorage is used (in KB)
 * and how many offline queue items are pending.
 */
export function getStorageHealth() {
  try {
    let totalBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) {
        totalBytes += (localStorage.getItem(key) || "").length * 2; // UTF-16
      }
    }
    return {
      usedKB: Math.round(totalBytes / 1024),
      queueSize: getOfflineQueue().length,
      entryCount: Object.keys(getEntries()).length,
      healthy: totalBytes < 4 * 1024 * 1024, // warn if over 4MB
    };
  } catch {
    return { usedKB: 0, queueSize: 0, entryCount: 0, healthy: true };
  }
}