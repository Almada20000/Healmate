import { getDayEntry, getGoals } from "./storage.js";
import { speak } from "./voice.js";
import { Capacitor } from "@capacitor/core";

// ─────────────────────────────────────────────
// NOTIFICATION TITLES
// ─────────────────────────────────────────────

const TITLES = {
  water: "💧 Hydration reminder",
  activity: "🏃 Movement reminder",
  sleep: "🌙 Wind-down reminder",
  meal_breakfast: "🍳 Breakfast time",
  meal_lunch: "🥗 Lunch time",
  meal_dinner: "🍽️ Dinner time",
  medicine: "💊 Medicine reminder",
  goals: "🌿 Daily goal check",
};

// ─────────────────────────────────────────────
// BUG FIX: notificationId was called but never defined
// Generates a stable numeric ID for each notification type
// ─────────────────────────────────────────────

const NOTIFICATION_ID_MAP = {
  water:      1001,
  activity:   1002,
  sleep:      1003,
  breakfast:  1004,
  lunch:      1005,
  dinner:     1006,
  goals:      1007,
};

function notificationId(key) {
  if (key in NOTIFICATION_ID_MAP) return NOTIFICATION_ID_MAP[key];
  // medicine0, medicine1, medicine2 etc.
  if (key.startsWith("medicine")) {
    const index = parseInt(key.replace("medicine", ""), 10) || 0;
    return 1100 + index;
  }
  // fallback: hash the key string to a number
  return Math.abs([...key].reduce((acc, c) => acc * 31 + c.charCodeAt(0), 0)) % 90000 + 10000;
}

// ─────────────────────────────────────────────
// HELPER: "HH:MM" → next Date occurrence
// ─────────────────────────────────────────────

function nextOccurrence(timeStr) {
  const [h, m] = String(timeStr || "08:00").split(":").map(Number);
  const now = new Date();
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return target;
}

// ─────────────────────────────────────────────
// HELPER: N minutes from now as Date
// ─────────────────────────────────────────────

function minutesFromNow(n) {
  return new Date(Date.now() + n * 60 * 1000);
}

// ─────────────────────────────────────────────
// SMART MESSAGE BUILDERS
// ─────────────────────────────────────────────

function waterMessage(entry, goals) {
  const left = Math.max(0, goals.water_goal - entry.water);
  const percent = Math.round((entry.water / goals.water_goal) * 100);

  if (entry.water >= goals.water_goal)
    return "You've hit your water goal today. Keep it up and stay refreshed!";
  if (percent >= 75)
    return `Almost there — just ${left} ml to go. One more glass and you've got it.`;
  if (percent >= 50)
    return `Halfway through your water goal. ${left} ml left — a glass now keeps the rhythm going.`;
  return `A gentle nudge — you're at ${entry.water} ml of your ${goals.water_goal} ml goal. Small sips add up.`;
}

function activityMessage(entry, goals) {
  const percent = Math.round((entry.steps / goals.steps_goal) * 100);

  if (entry.steps >= goals.steps_goal)
    return "Step goal reached! You've moved well today. Celebrate that.";
  if (percent >= 75)
    return `Almost at your step goal — ${(goals.steps_goal - entry.steps).toLocaleString()} steps to go. A short walk finishes it.`;
  if (percent >= 40)
    return `Good progress — ${entry.steps.toLocaleString()} steps so far. A 10-minute walk can move things nicely.`;
  return "Every step forward matters. A short walk — even just around the room — is a great start.";
}

function sleepMessage(goals) {
  const hour = new Date().getHours();
  if (hour >= 21 || hour < 3)
    return `Your sleep goal is ${goals.sleep_goal} hours. Dimming screens and winding down now supports deep, restful sleep.`;
  return `A reminder to protect your sleep window tonight. Aim for ${goals.sleep_goal} hours — your mind and body will feel the difference.`;
}

function mealMessage(meal) {
  const messages = {
    breakfast: "Starting your day with a nourishing breakfast supports energy, focus, and stable blood sugar all morning.",
    lunch:     "Time for lunch. A balanced meal now helps avoid the afternoon energy dip.",
    dinner:    "Dinner time. A lighter evening meal, eaten at least 2 hours before bed, supports better sleep and digestion.",
  };
  return messages[meal] || "Time for a nourishing meal.";
}

function medicineMessage(name) {
  if (name)
    return `Time to take your ${name}. Consistency is key — taking medicine at the same time each day helps it work best.`;
  return "Medicine reminder — time for your scheduled dose. Consistent timing helps medicine work at its best.";
}

function goalCheckMessage(entry, goals) {
  const waterDone = entry.water >= goals.water_goal;
  const sleepDone = entry.sleep >= goals.sleep_goal;
  const stepsDone = entry.steps >= goals.steps_goal;
  const done = [waterDone, sleepDone, stepsDone].filter(Boolean).length;

  if (done === 3) return "A strong wellness day — all three goals reached. Take a moment to appreciate that. 🌿";
  if (done === 2) return "Two goals reached today. One more to go — you're very close to a complete wellness day.";
  if (done === 1) return "One goal ticked off today. Every bit of progress matters. Choose one small action for the next goal.";
  return "Your daily goal check — how are water, sleep, and activity looking today? One small step is all it takes.";
}

// ─────────────────────────────────────────────
// CAPACITOR LOCAL NOTIFICATIONS LOADER
// ─────────────────────────────────────────────

import { LocalNotifications } from "@capacitor/local-notifications";

// ─────────────────────────────────────────────
// BUG FIX: unified isNative() check
// Previously mixed window.Capacitor and imported Capacitor — now consistent
// ─────────────────────────────────────────────

function isNative() {
  console.log("Capacitor platform:", Capacitor.getPlatform());
  console.log("Is native:", Capacitor.isNativePlatform());

  return Capacitor.isNativePlatform();
}

// ─────────────────────────────────────────────
// PERMISSION
// ─────────────────────────────────────────────

export async function requestNotificationPermission() {
  // Browser / web
  if (!isNative()) {
    if (!("Notification" in window)) return "unsupported";
    if (Notification.permission === "granted") return "granted";
    return await Notification.requestPermission();
  }

  // Android / iOS via Capacitor
  const ln = LocalNotifications;
  if (!ln) return "unsupported";

  try {
    const current = await ln.checkPermissions();
    if (current.display === "granted") return "granted";

    const requested = await ln.requestPermissions();
    console.log("Notification permission result:", requested);
    return requested.display ?? "denied";
  } catch (error) {
    console.error("Notification permission error:", error);
    return "unsupported";
  }
}

export async function checkNotificationPermission() {
  console.log("=== CHECKING PERMISSION ===");

  if (!isNative()) {
    console.log("Not native");
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission;
  }

  const ln = LocalNotifications;

  console.log("LocalNotifications:", ln);

  if (!ln) return "unsupported";

  try {
    const result = await ln.checkPermissions();

    console.log("Permission result:", result);

    return result.display;
  } catch (error) {
    console.error("Permission error:", error);
    return "unsupported";
  }
}

// ─────────────────────────────────────────────
// NATIVE REMINDERS (Android / iOS)
// BUG FIX 1: Added createChannel() — required on Android 8+
// BUG FIX 2: Replaced { every: "hour", count } with { at: Date, repeats: true }
//            because "every hour" scheduling is unreliable on Android
// ─────────────────────────────────────────────

export async function scheduleNativeReminders(reminders, goals) {
  if (!isNative()) {
    return { scheduled: false, reason: "Running on web" };
  }

  const ln = LocalNotifications;
  if (!ln) {
    return { scheduled: false, reason: "Native notifications unavailable" };
  }

  const permission = await requestNotificationPermission();

   console.log("=== PERMISSION RESULT ===");
   console.log(permission);

   if (permission !== "granted") {
  console.log("=== PERMISSION NOT GRANTED ===");

    return {
    scheduled: false,
    reason: "Notification permission not granted",
    };
  }

  // BUG FIX: Create Android notification channel (silently dropped without this on Android 8+)
  try {
    await ln.createChannel({
      id: "healmate_wellness",
      name: "Wellness Reminders",
      description: "HealMate hydration, activity, sleep and goal reminders",
      importance: 4,   // HIGH
      visibility: 1,   // PUBLIC
      vibration: true,
    });
  } catch (e) {
    console.warn("createChannel error (non-fatal):", e);
  }

  // Cancel previously scheduled notifications
  try {
    const { notifications: pending } = await ln.getPending();
    if (pending.length > 0) {
      await ln.cancel({ notifications: pending.map(({ id }) => ({ id })) });
    }
  } catch (error) {
    console.warn("Unable to clear existing notifications:", error);
  }

  const notifications = [];

  // ── Water ──────────────────────────────────────────────────────────────────
  // BUG FIX: schedule at concrete Date objects instead of { every: "hour" }
  if (reminders.water_reminders_enabled && reminders.water_interval_minutes > 0) {
    const interval = reminders.water_interval_minutes;
    for (let i = 1; i <= 12; i++) {
      notifications.push({
        id: notificationId("water") + i,
        title: TITLES.water,
        body: `Your daily goal is ${goals.water_goal} ml. Small sips add up.`,
        schedule: { at: minutesFromNow(interval * i), allowWhileIdle: true },
        channelId: "healmate_wellness",
      });
    }
  }

  // ── Activity ───────────────────────────────────────────────────────────────
  if (reminders.activity_reminders_enabled && reminders.activity_interval_minutes > 0) {
    const interval = reminders.activity_interval_minutes;
    for (let i = 1; i <= 8; i++) {
      notifications.push({
        id: notificationId("activity") + i,
        title: TITLES.activity,
        body: "Every step forward matters. A short walk can reset the day.",
        schedule: { at: minutesFromNow(interval * i), allowWhileIdle: true },
        channelId: "healmate_wellness",        
      });
    }
  }

  // ── Sleep ──────────────────────────────────────────────────────────────────
  if (reminders.sleep_reminders_enabled) {
    notifications.push({
      id: notificationId("sleep"),
      title: TITLES.sleep,
      body: `Protect your rest window. Your goal is ${goals.sleep_goal} hours.`,
      schedule: { at: nextOccurrence(reminders.sleep_time), repeats: true, allowWhileIdle: true },
      channelId: "healmate_wellness",      
    });
  }

  // ── Meals ──────────────────────────────────────────────────────────────────
  if (reminders.meal_reminders_enabled) {
    [
      { key: "breakfast", timeKey: "breakfast_time", title: TITLES.meal_breakfast },
      { key: "lunch",     timeKey: "lunch_time",     title: TITLES.meal_lunch },
      { key: "dinner",    timeKey: "dinner_time",     title: TITLES.meal_dinner },
    ].forEach(({ key, timeKey, title }) => {
      notifications.push({
        id: notificationId(key),
        title,
        body: mealMessage(key),
        schedule: { at: nextOccurrence(reminders[timeKey]), repeats: true, allowWhileIdle: true },
        channelId: "healmate_wellness",       
      });
    });
  }

  // ── Medicine ───────────────────────────────────────────────────────────────
  if (reminders.medicine_reminders_enabled && reminders.medicine_times?.length > 0) {
    reminders.medicine_times.forEach((time, i) => {
      notifications.push({
        id: notificationId(`medicine${i}`),
        title: TITLES.medicine,
        body: medicineMessage(reminders.medicine_name),
        schedule: { at: nextOccurrence(time), repeats: true, allowWhileIdle: true },
        channelId: "healmate_wellness",       
      });
    });
  }

  // ── Goal check ─────────────────────────────────────────────────────────────
  notifications.push({
    id: notificationId("goals"),
    title: TITLES.goals,
    body: "Celebrate what you did today and choose one tiny next step.",
    schedule: { at: nextOccurrence(reminders.goal_check_time), repeats: true, allowWhileIdle: true },
    channelId: "healmate_wellness",
  });

  try {
  console.log("=== ABOUT TO SCHEDULE ===");
  console.log(notifications);

  const result = await ln.schedule({ notifications });

  console.log("=== SCHEDULE SUCCESS ===");
  console.log(result);

  return { scheduled: true, count: notifications.length };
} catch (error) {
  console.error("=== SCHEDULE FAILED ===");
  console.error(error);

  return {
    scheduled: false,
    reason: error?.message || "Could not schedule native notifications",
  };
}
}

// ─────────────────────────────────────────────
// BROWSER / IN-APP NOTIFICATION
// ─────────────────────────────────────────────

export async function showNotification(title, body, voiceEnabled = false) {
  try {
    if (
      typeof window !== "undefined" &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted" &&
      navigator.serviceWorker
    ) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        body,
        icon: "/favicon.svg",
        badge: "/favicon.svg",
        tag: `healmate-${title}`,
        renotify: true,
      });
    }
  } catch (error) {
    console.error("Notification display failed:", error);
  }

  if (voiceEnabled) {
    try {
      await speak(body, {
        rate: 0.96,
        pitch: 1,
        volume: 1,
        lang: "en-US",
      });
    } catch (error) {
      console.error("Voice reminder failed:", error);
    }
  }
}

// ─────────────────────────────────────────────
// IN-APP INTERVAL REMINDERS
// Runs while the app is open. Checks real progress before speaking.
// ─────────────────────────────────────────────

let activeReminderCleanup = null;
let activeReminderKey = null;

export function scheduleWellnessReminders(reminders, goals) {
  const key = JSON.stringify({
    reminders,
    goals,
  });

  if (activeReminderCleanup && activeReminderKey !== key) {
    activeReminderCleanup();
    activeReminderCleanup = null;
  }

  activeReminderKey = key;
  const timers = [];
  const voice = reminders.voice_reminders_enabled;

  // Water
  const waterMs = reminders.water_interval_minutes * 60 * 1000;
  if (reminders.water_reminders_enabled && waterMs > 0) {
    timers.push(setInterval(() => {
      const entry = getDayEntry();
      showNotification(TITLES.water, waterMessage(entry, goals), voice);
    }, waterMs));
  }

  // Activity
  const activityMs = reminders.activity_interval_minutes * 60 * 1000;
  if (reminders.activity_reminders_enabled && activityMs > 0) {
    timers.push(setInterval(() => {
      const entry = getDayEntry();
      showNotification(TITLES.activity, activityMessage(entry, goals), voice);
    }, activityMs));
  }

  // Meals
  if (reminders.meal_reminders_enabled) {
    ["breakfast", "lunch", "dinner"].forEach((meal) => {
      const timeKey = `${meal}_time`;
      const [h, m] = String(reminders[timeKey] || "12:00").split(":").map(Number);
      const now = new Date();
      const target = new Date();
      target.setHours(h, m, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const msUntil = target - now;

      const timeout = setTimeout(() => {
        showNotification(TITLES[`meal_${meal}`], mealMessage(meal), voice);
        timers.push(setInterval(() => {
          showNotification(TITLES[`meal_${meal}`], mealMessage(meal), voice);
        }, 24 * 60 * 60 * 1000));
      }, msUntil);

      timers.push(timeout);
    });
  }

  // Medicine
  if (reminders.medicine_reminders_enabled && reminders.medicine_times?.length > 0) {
    reminders.medicine_times.forEach((time) => {
      const [h, m] = String(time || "08:00").split(":").map(Number);
      const now = new Date();
      const target = new Date();
      target.setHours(h, m, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const msUntil = target - now;

      const timeout = setTimeout(() => {
        showNotification(TITLES.medicine, medicineMessage(reminders.medicine_name), voice);
        timers.push(setInterval(() => {
          showNotification(TITLES.medicine, medicineMessage(reminders.medicine_name), voice);
        }, 24 * 60 * 60 * 1000));
      }, msUntil);

      timers.push(timeout);
    });
  }

  // Sleep wind-down
  if (reminders.sleep_reminders_enabled) {
    const [h, m] = String(reminders.sleep_time || "22:30").split(":").map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const msUntil = target - now;

    const timeout = setTimeout(() => {
      showNotification(TITLES.sleep, sleepMessage(goals), voice);
      timers.push(setInterval(() => {
        showNotification(TITLES.sleep, sleepMessage(goals), voice);
      }, 24 * 60 * 60 * 1000));
    }, msUntil);

    timers.push(timeout);
  }

  // Goal check
  {
    const [h, m] = String(reminders.goal_check_time || "20:00").split(":").map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const msUntil = target - now;

    const timeout = setTimeout(() => {
      const entry = getDayEntry();
      showNotification(TITLES.goals, goalCheckMessage(entry, goals), voice);
      timers.push(setInterval(() => {
        const e = getDayEntry();
        showNotification(TITLES.goals, goalCheckMessage(e, goals), voice);
      }, 24 * 60 * 60 * 1000));
    }, msUntil);

    timers.push(timeout);
  }

  activeReminderCleanup = () => {
    timers.forEach((t) => {
      clearInterval(t);
      clearTimeout(t);
    });
  };

  return activeReminderCleanup;
}

// ─────────────────────────────────────────────
// LEGACY EXPORTS
// ─────────────────────────────────────────────

export { scheduleWellnessReminders as default };

export function getReminderMessages(entry = getDayEntry(), goals = getGoals()) {
  return [
    waterMessage(entry, goals),
    activityMessage(entry, goals),
    sleepMessage(goals),
  ];
}

