// HealMate Service Worker
// Handles background sync, offline caching, and battery-efficient scheduling.
// This runs in a separate thread from the main app — no React, no DOM.

const CACHE_NAME = "healmate-v1";
const OFFLINE_FALLBACK = "/index.html";

// Files to pre-cache so the app works fully offline
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/favicon.svg",
];

// ─────────────────────────────────────────────
// INSTALL — pre-cache shell files
// ─────────────────────────────────────────────

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // Silently ignore if some assets aren't available yet
      });
    })
  );
  self.skipWaiting();
});

// ─────────────────────────────────────────────
// ACTIVATE — clean up old caches
// ─────────────────────────────────────────────

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ─────────────────────────────────────────────
// FETCH — network first, cache fallback
// Cache-first for static assets, network-first for API calls.
// ─────────────────────────────────────────────

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Never cache API calls or cross-origin requests
  if (
    url.pathname.startsWith("/api") ||
    url.origin !== self.location.origin ||
    event.request.method !== "GET"
  ) {
    return;
  }

  // Static assets (JS, CSS, images) — cache first
  if (
    url.pathname.match(/\.(js|css|png|svg|ico|woff2?)$/)
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // HTML navigation — network first, fallback to cached index
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then(
          (cached) => cached || caches.match(OFFLINE_FALLBACK)
        )
      )
  );
});

// ─────────────────────────────────────────────
// BACKGROUND SYNC — flush offline queue when back online
// ─────────────────────────────────────────────

self.addEventListener("sync", (event) => {
  if (event.tag === "healmate-sync") {
    event.waitUntil(notifyClientsToSync());
  }
});

async function notifyClientsToSync() {
  const clients = await self.clients.matchAll({ type: "window" });
  clients.forEach((client) => {
    client.postMessage({ type: "BACKGROUND_SYNC" });
  });
}

// ─────────────────────────────────────────────
// PUSH NOTIFICATIONS (future use — foundation is here)
// ─────────────────────────────────────────────

self.addEventListener("push", (event) => {
  if (!event.data) return;
  try {
    const data = event.data.json();
    event.waitUntil(
      self.registration.showNotification(data.title || "HealMate", {
        body: data.body || "",
        icon: "/favicon.svg",
        badge: "/favicon.svg",
        tag: data.tag || "healmate",
        data: data.url ? { url: data.url } : undefined,
      })
    );
  } catch {
    // Malformed push payload — ignore
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const existing = clients.find((c) => c.url === url && "focus" in c);
        if (existing) return existing.focus();
        return self.clients.openWindow(url);
      })
  );
});