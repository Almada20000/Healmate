import { getGoals, getEntries, todayKey } from "./storage.js";
import { speak, stopSpeaking } from "./voice.js";

const BRIEFING_PLAYED_KEY = "healmate:morningBriefing:lastPlayed";

// Track whether a briefing is currently in progress so stop works reliably
let briefingAborted = false;

/**
 * Builds the morning briefing text from the previous night's data
 * and today's goals. The voice is warm, personal and encouraging —
 * never clinical or robotic.
 *
 * @returns {{ text: string, lines: string[] }}
 */
export function buildMorningBriefing() {
  const goals = getGoals();
  const entries = getEntries();
  const today = todayKey();

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = todayKey(yesterday);
  const prev = entries[yesterdayKey] || {};
  const todayEntry = entries[today] || {};

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" :
    hour < 17 ? "Good afternoon" :
    "Good evening";

  const lines = [];

  lines.push(`${greeting}.`);

  const sleep = prev.sleep || todayEntry.sleep || 0;
  const sleepHours = Math.floor(sleep);
  const sleepMins = Math.round((sleep - sleepHours) * 60);
  const sleepQuality = prev.sleepQuality || todayEntry.sleepQuality || 0;

  if (sleep > 0) {
    const sleepDuration =
      sleepMins > 0
        ? `${sleepHours} hour${sleepHours !== 1 ? "s" : ""} and ${sleepMins} minute${sleepMins !== 1 ? "s" : ""}`
        : `${sleepHours} hour${sleepHours !== 1 ? "s" : ""}`;

    const sleepComment =
      sleep >= goals.sleep_goal
        ? "That's a solid night of rest."
        : sleep >= goals.sleep_goal * 0.8
        ? "You're close to your sleep goal."
        : "Your body may appreciate an earlier wind-down tonight.";

    const qualityComment =
      sleepQuality >= 80
        ? "Your sleep quality was excellent."
        : sleepQuality >= 60
        ? "Sleep quality was good."
        : sleepQuality > 0
        ? "Sleep quality could be improved tonight."
        : "";

    lines.push(`You slept ${sleepDuration}. ${sleepComment}${qualityComment ? " " + qualityComment : ""}`);
  } else {
    lines.push("I don't have your sleep data from last night yet. You can log it in the dashboard.");
  }

  const steps = prev.steps || 0;
  if (steps > 0) {
    const stepsPercent = Math.round((steps / goals.steps_goal) * 100);
    const stepsComment =
      steps >= goals.steps_goal
        ? "You reached your full step goal. That's a great result."
        : steps >= goals.steps_goal * 0.75
        ? `You reached ${stepsPercent}% of your step goal. Strong effort.`
        : `You completed ${steps.toLocaleString()} steps, which is ${stepsPercent}% of your goal. Every step still matters.`;
    lines.push(stepsComment);
  }

  const water = prev.water || 0;
  if (water > 0) {
    const waterPercent = Math.round((water / goals.water_goal) * 100);
    const waterComment =
      water >= goals.water_goal
        ? "You hit your hydration goal yesterday. Well done."
        : water >= goals.water_goal * 0.75
        ? `You reached ${waterPercent}% of your water goal. A great effort.`
        : `Hydration was ${waterPercent}% of your goal. Starting with a glass of water now is a great first step.`;
    lines.push(waterComment);
  }

  const todayGoals = [];
  if (sleep < goals.sleep_goal) todayGoals.push("a good night of sleep");
  if (water < goals.water_goal) todayGoals.push("steady hydration");
  todayGoals.push(`${goals.steps_goal.toLocaleString()} steps`);

  const focus = todayGoals.length > 1
    ? `Today, let's focus on ${todayGoals.slice(0, -1).join(", ")} and ${todayGoals[todayGoals.length - 1]}.`
    : `Today, let's focus on ${todayGoals[0]}.`;

  lines.push(focus);
  lines.push("Let's have a healthy day.");

  return { lines, text: lines.join(" ") };
}

/**
 * Returns true if the morning briefing has already been spoken today.
 */
export function wasBriefingPlayedToday() {
  const last = localStorage.getItem(BRIEFING_PLAYED_KEY);
  return last === todayKey();
}

function markBriefingPlayed() {
  localStorage.setItem(BRIEFING_PLAYED_KEY, todayKey());
}

/**
 * Immediately stops any in-progress briefing speech.
 * Safe to call even if nothing is playing.
 */
export function stopMorningBriefing() {
  briefingAborted = true;
  stopSpeaking();
}

/**
 * Speaks the morning briefing aloud. Marks it as played so auto-play
 * only happens once per day. Can be called manually to replay.
 *
 * @param {{ force?: boolean }} [options]
 * @returns {Promise<{ played: boolean, briefing: { text: string, lines: string[] } }>}
 */
export async function playMorningBriefing(options = {}) {
  const briefing = buildMorningBriefing();

  const shouldPlay = options.force || !wasBriefingPlayedToday();

  if (shouldPlay) {
    // Reset the abort flag before starting
    briefingAborted = false;
    markBriefingPlayed();

    // Small delay so the UI is fully rendered before speaking starts
    await new Promise((resolve) => setTimeout(resolve, 600));

    // Only speak if nothing called stop() during the delay
    if (!briefingAborted) {
      await speak(briefing.text, { rate: 0.9, pitch: 1, volume: 1 });
    }
  }

  return { played: shouldPlay && !briefingAborted, briefing };
}
