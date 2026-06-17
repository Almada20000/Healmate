import { Health } from "@capgo/capacitor-health";
import { Motion } from "@capacitor/motion";

import { getDayEntry, todayKey, updateDayEntry } from "./storage.js";

export const STEP_SOURCES = {
  HEALTH_CONNECT: "Health Connect",
  HEALTH_KIT: "Apple Health",
  SENSOR: "Device sensors",
  MANUAL: "Manual entry",
};

const SENSOR_STEP_KEY_PREFIX = "healmate:sensorSteps:";

// Tuning values for the simple step-detection algorithm.
// "Magnitude" is the combined strength of motion across x, y, z.
const STEP_PEAK_THRESHOLD = 11.5; // m/s^2 - a footstep pushes this above resting gravity (~9.8)
const STEP_RESET_THRESHOLD = 9.0; // m/s^2 - motion must drop back below this before counting the next step
const MIN_STEP_INTERVAL_MS = 300; // ignore anything faster than ~3 steps/second (likely noise)

let sensorListenerHandle = null;
let isAboveThreshold = false;
let lastStepTime = 0;

// Cache health-platform availability/authorization so we don't re-request
// permissions on every sync tick (previously this fired every 60s).
let healthPlatformState = null; // { available: boolean, authorized: boolean, platform: string } | null
let healthPlatformCheckedAt = 0;
const HEALTH_PLATFORM_RECHECK_MS = 5 * 60 * 1000; // re-check availability every 5 minutes

function getStoredSensorSteps(day = todayKey()) {
  try {
    const raw = localStorage.getItem(`${SENSOR_STEP_KEY_PREFIX}${day}`);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

function setStoredSensorSteps(count, day = todayKey()) {
  try {
    localStorage.setItem(`${SENSOR_STEP_KEY_PREFIX}${day}`, String(count));
  } catch {
    // Storage full or unavailable — step count stays in memory for this session only.
  }
}

/**
 * Starts listening to the device accelerometer and counts steps using a
 * simple peak-detection algorithm. This only runs while the app is open
 * and is used as a fallback when Health Connect / Apple Health are not
 * available on the device.
 *
 * Safe to call multiple times — it will only attach one listener.
 *
 * @param {(count: number) => void} onStepCountChange Called every time a new step is detected.
 * @returns {Promise<object|null>} The listener handle, or null if motion sensors are unavailable.
 */
export async function startSensorStepFallback(onStepCountChange) {
  if (sensorListenerHandle) return sensorListenerHandle;

  try {
    if (typeof Motion.requestPermissions === "function") {
      const permission = await Motion.requestPermissions();
      // Some platforms return { accelerometer: "denied" } instead of throwing.
      if (permission && permission.accelerometer === "denied") {
        return null;
      }
    }

    sensorListenerHandle = await Motion.addListener("accel", (event) => {
      const data = event.acceleration || event.accelerationIncludingGravity;
      if (!data || data.x === undefined || data.x === null) return;

      const { x, y, z } = data;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();

      if (!isAboveThreshold && magnitude > STEP_PEAK_THRESHOLD) {
        isAboveThreshold = true;

        if (now - lastStepTime > MIN_STEP_INTERVAL_MS) {
          lastStepTime = now;
          const day = todayKey();
          const next = getStoredSensorSteps(day) + 1;
          setStoredSensorSteps(next, day);
          if (onStepCountChange) onStepCountChange(next);
        }
      } else if (isAboveThreshold && magnitude < STEP_RESET_THRESHOLD) {
        isAboveThreshold = false;
      }
    });

    return sensorListenerHandle;
  } catch (error) {
    console.warn("[stepTracking] Motion sensor fallback unavailable:", error?.message || error);
    sensorListenerHandle = null;
    return null;
  }
}

/**
 * Stops the accelerometer step-counting listener, if it is running.
 * Safe to call even if no listener is active.
 */
export async function stopSensorStepFallback() {
  if (sensorListenerHandle) {
    try {
      await sensorListenerHandle.remove();
    } catch {
      // Listener may already be detached (e.g. app backgrounded) — ignore.
    } finally {
      sensorListenerHandle = null;
      isAboveThreshold = false;
    }
  }
}

/**
 * Checks (and caches) whether a native health platform is available and
 * authorized for reading steps. Re-checks at most every 5 minutes so we
 * don't hammer the permission system on every poll.
 */
async function getHealthPlatformAuthorization() {
  const now = Date.now();
  if (healthPlatformState && now - healthPlatformCheckedAt < HEALTH_PLATFORM_RECHECK_MS) {
    return healthPlatformState;
  }

  try {
    const availability = await Health.isAvailable();
    if (!availability?.available) {
      healthPlatformState = { available: false, authorized: false, platform: availability?.platform };
      healthPlatformCheckedAt = now;
      return healthPlatformState;
    }

    const status = await Health.requestAuthorization({ read: ["steps"], write: [] });
    const authorized = Boolean(status?.readAuthorized?.includes("steps"));

    healthPlatformState = { available: true, authorized, platform: availability.platform };
    healthPlatformCheckedAt = now;
    return healthPlatformState;
  } catch (error) {
    console.warn("[stepTracking] Health platform check failed:", error?.message || error);
    healthPlatformState = { available: false, authorized: false, platform: undefined };
    healthPlatformCheckedAt = now;
    return healthPlatformState;
  }
}

/**
 * Attempts to read today's step count from Health Connect (Android) or
 * Apple Health (iOS) via the @capgo/capacitor-health plugin.
 *
 * Authorization status is cached (see getHealthPlatformAuthorization) so
 * this can be called frequently without re-prompting the user each time.
 *
 * @returns {Promise<{steps: number, source: string}|null>} Today's steps and the
 * source label, or null if the health platform is unavailable or denied.
 */
export async function getStepsFromHealthPlatform() {
  try {
    const state = await getHealthPlatformAuthorization();
    if (!state.available || !state.authorized) return null;

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();

    const { samples } = await Health.readSamples({
      dataType: "steps",
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      limit: 1000,
    });

    const total = (samples || []).reduce((sum, sample) => sum + (Number(sample?.value) || 0), 0);
    const source = state.platform === "ios" ? STEP_SOURCES.HEALTH_KIT : STEP_SOURCES.HEALTH_CONNECT;

    return { steps: Math.round(total), source };
  } catch (error) {
    console.warn("[stepTracking] Failed to read steps from health platform:", error?.message || error);
    return null;
  }
}

/**
 * Main entry point for automatic step tracking.
 *
 * Order of preference:
 * 1. Health Connect (Android) or Apple Health (iOS), if available and authorized.
 * 2. On-device accelerometer step counting (while the app is open).
 * 3. Whatever step count is already stored (manual entry).
 *
 * Saves the result into today's day entry and returns it.
 *
 * @param {(result: {steps: number, source: string}) => void} [onStepCountChange]
 *   Optional callback fired whenever the sensor fallback detects a new step.
 * @returns {Promise<{steps: number, source: string}>}
 */
export async function syncSteps(onStepCountChange) {
  try {
    const healthResult = await getStepsFromHealthPlatform();

    if (healthResult) {
      // A real health platform is available — make sure the sensor fallback
      // isn't also running and double-counting in the background.
      await stopSensorStepFallback();
      updateDayEntry(todayKey(), { steps: healthResult.steps });
      return healthResult;
    }

    await startSensorStepFallback((count) => {
      updateDayEntry(todayKey(), { steps: count });
      if (onStepCountChange) onStepCountChange({ steps: count, source: STEP_SOURCES.SENSOR });
    });

    const sensorSteps = getStoredSensorSteps();
    if (sensorSteps > 0) {
      updateDayEntry(todayKey(), { steps: sensorSteps });
      return { steps: sensorSteps, source: STEP_SOURCES.SENSOR };
    }

    const entry = getDayEntry();
    return { steps: entry.steps || 0, source: STEP_SOURCES.MANUAL };
  } catch (error) {
    console.warn("[stepTracking] syncSteps failed, falling back to stored entry:", error?.message || error);
    const entry = getDayEntry();
    return { steps: entry.steps || 0, source: STEP_SOURCES.MANUAL };
  }
}