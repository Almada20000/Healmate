import api from "./api.js";
import { getOfflineQueue, saveOfflineQueue } from "./storage.js";

// ─────────────────────────────────────────────
// NETWORK STATUS
// ─────────────────────────────────────────────

export function isOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

/**
 * Waits for the device to come back online.
 * Resolves immediately if already online.
 * @returns {Promise<void>}
 */
export function waitForOnline() {
  if (isOnline()) return Promise.resolve();
  return new Promise((resolve) => {
    const handler = () => {
      window.removeEventListener("online", handler);
      resolve();
    };
    window.addEventListener("online", handler);
  });
}

// ─────────────────────────────────────────────
// QUEUE MANAGEMENT
// ─────────────────────────────────────────────

const MAX_RETRIES = 5;
const RETRY_BACKOFF_MS = [5000, 15000, 30000, 60000, 120000];

/**
 * Adds a failed mutation to the offline queue with metadata.
 * Deduplicates by endpoint + user_id so the same action doesn't
 * stack up (e.g. multiple water additions collapse into the latest one).
 */
export function queueMutation(endpoint, payload) {
  const queue = getOfflineQueue();
  const id = `${endpoint}:${payload?.user_id || "anon"}`;

  // Remove any previous entry for the same endpoint + user so we keep the latest
  const filtered = queue.filter((item) => item.id !== id);

  filtered.push({
    id,
    endpoint,
    payload,
    retries: 0,
    createdAt: new Date().toISOString(),
    nextRetryAt: new Date().toISOString(),
  });

  saveOfflineQueue(filtered);
  return filtered.length;
}

/**
 * Posts to the API. If offline or the request fails, queues it for later.
 * Returns { queued: true } if saved offline, or the API response if online.
 */
export async function postWithOfflineQueue(endpoint, payload) {
  if (!isOnline()) {
    const count = queueMutation(endpoint, payload);
    return { queued: true, queueSize: count };
  }

  try {
    const response = await api.post(endpoint, payload);
    return response.data ?? response;
  } catch (error) {
    const count = queueMutation(endpoint, payload);
    throw Object.assign(error, { queued: true, queueSize: count });
  }
}

// ─────────────────────────────────────────────
// SYNC ENGINE
// ─────────────────────────────────────────────

let isSyncing = false;

/**
 * Attempts to flush the offline queue. Items that keep failing are
 * retried with exponential backoff. Items that exceed MAX_RETRIES
 * are dropped with a console warning.
 *
 * @returns {Promise<{ synced: number, remaining: number, dropped: number }>}
 */
export async function syncOfflineQueue() {
  if (!isOnline() || isSyncing) {
    return { synced: 0, remaining: getOfflineQueue().length, dropped: 0 };
  }

  isSyncing = true;
  const queue = getOfflineQueue();
  const now = new Date();
  const remaining = [];
  let synced = 0;
  let dropped = 0;

  for (const item of queue) {
    // Respect backoff — skip if not yet time to retry
    if (item.nextRetryAt && new Date(item.nextRetryAt) > now) {
      remaining.push(item);
      continue;
    }

    try {
      await api.post(item.endpoint, item.payload);
      synced += 1;
    } catch {
      const retries = (item.retries || 0) + 1;

      if (retries >= MAX_RETRIES) {
        console.warn(`[HealMate offline] Dropping queue item after ${MAX_RETRIES} retries:`, item.endpoint);
        dropped += 1;
        continue;
      }

      const backoffMs = RETRY_BACKOFF_MS[retries - 1] || 120000;
      remaining.push({
        ...item,
        retries,
        nextRetryAt: new Date(Date.now() + backoffMs).toISOString(),
      });
    }
  }

  saveOfflineQueue(remaining);
  isSyncing = false;

  return { synced, remaining: remaining.length, dropped };
}

// ─────────────────────────────────────────────
// AUTO-SYNC ON RECONNECT
// ─────────────────────────────────────────────

let autoSyncListenerAttached = false;
const syncListeners = new Set();

/**
 * Subscribes to sync status changes.
 * The callback receives { synced, remaining, dropped } after each sync.
 * Returns an unsubscribe function.
 */
export function onSyncStatusChange(callback) {
  syncListeners.add(callback);
  return () => syncListeners.delete(callback);
}

function notifyListeners(result) {
  syncListeners.forEach((cb) => cb(result));
}

/**
 * Call once at app startup. Automatically syncs the offline queue
 * whenever the device comes back online.
 */
export function startAutoSync() {
  if (autoSyncListenerAttached) return;
  autoSyncListenerAttached = true;

  const handleOnline = async () => {
    // Small delay to let the connection stabilise
    await new Promise((r) => setTimeout(r, 1500));
    const result = await syncOfflineQueue();
    notifyListeners(result);
  };

  window.addEventListener("online", handleOnline);

  // Also try on app focus (handles cases where the app was backgrounded)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && isOnline()) {
      syncOfflineQueue().then(notifyListeners);
    }
  });
}

// ─────────────────────────────────────────────
// STORAGE EXPORT (kept for backward compat)
// ─────────────────────────────────────────────

export { getOfflineQueue, saveOfflineQueue };