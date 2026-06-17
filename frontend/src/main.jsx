import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register service worker for offline caching and background sync.
// Works in browser, PWA, and inside the Capacitor WebView.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        // Register for background sync so offline queue flushes on reconnect
        if ("sync" in registration) {
          registration.sync.register("healmate-sync").catch(() => {});
        }

        // Listen for messages from the service worker
        navigator.serviceWorker.addEventListener("message", (event) => {
          if (event.data?.type === "BACKGROUND_SYNC") {
            // Service worker is telling us to sync — fire the online handler
            window.dispatchEvent(new Event("online"));
          }
        });
      })
      .catch(() => {
        // SW not supported or blocked — app still works fully, just no SW caching
      });
  });
}