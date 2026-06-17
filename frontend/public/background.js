// HealMate Background Runner
// Runs every 15 minutes even when the app is closed (Android/iOS).
// Battery budget: this file must finish in under 30 seconds.
// No DOM, no React — pure JS only.

addEventListener("healmate:background", async (event) => {
  const { detail } = event;

  try {
    // Sync the offline queue if online
    if (navigator.onLine) {
      detail.completed();
      return;
    }

    // Tell the main app thread to sync when it next opens
    localStorage.setItem(
      "healmate:backgroundSync:pending",
      new Date().toISOString()
    );

    detail.completed();
  } catch {
    detail.completed();
  }
});