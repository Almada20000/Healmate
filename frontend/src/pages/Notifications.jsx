import { Bell, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import {
  checkNotificationPermission,
  requestNotificationPermission,
  scheduleNativeReminders,
  scheduleWellnessReminders,
} from "../services/notifications";
import { getGoals, getReminders } from "../services/storage";

export default function Notifications({ theme, onToggleTheme }) {
  const [status, setStatus] = useState("");
  const [permission, setPermission] = useState("checking...");
  const goals = getGoals();
  const reminders = getReminders();

  // Check real permission on mount — works on Android native too
useEffect(() => {
  const loadPermission = async () => {
    try {
      const result = await Promise.race([
        checkNotificationPermission(),
        new Promise((resolve) =>
          setTimeout(() => resolve("timeout"), 3000)
        ),
      ]);

      if (result === "timeout") {
        setPermission("unknown");
      } else {
        setPermission(result || "unknown");
      }
    } catch (error) {
      console.error(error);
      setPermission("error");
    }
  };

  loadPermission();
}, []);

  const enableNotifications = async () => {
    const permResult = await requestNotificationPermission();
    setPermission(permResult);

    if (permResult !== "granted") {
      setStatus(
        permResult === "unsupported"
          ? "Notifications are not supported on this device. Reminders will stay visible in the app."
          : "Notifications are not enabled yet. Please allow them in your device settings."
      );
      return;
    }

    const nativeResult = await scheduleNativeReminders(reminders, goals);
    scheduleWellnessReminders(reminders, goals);
    setStatus(
      nativeResult.scheduled
        ? `✅ Scheduled ${nativeResult.count} reminders successfully!`
        : "Reminders are active while HealMate is open."
    );
  };

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">Notifications</p>
            <h1>Encouraging nudges</h1>
            <p>Gentle reminders for hydration, movement, wind-down, and goal check-ins.</p>
          </div>
          <button className="primary-button" type="button" onClick={enableNotifications}>
            <Bell size={18} /> Enable reminders
          </button>
        </header>

        {status && (
          <p className="status success" role="status">
            {status}
          </p>
        )}

        <section className="grid two-column">
          <div className="card">
            <h2><CheckCircle2 size={18} /> Permission status</h2>
            <p className="metric-value">{permission}</p>
            <p>
              HealMate requests permission before scheduling anything and
              continues to work offline if notifications are unavailable.
            </p>
          </div>

          <div className="card">
            <h2><Clock size={18} /> Current reminder plan</h2>
            <ul className="insight-list">
              <li className="insight-item">Water: every {reminders.water_interval_minutes} minutes</li>
              <li className="insight-item">Activity: every {reminders.activity_interval_minutes} minutes</li>
              <li className="insight-item">Sleep wind-down: {reminders.sleep_time}</li>
              <li className="insight-item">Goal reflection: {reminders.goal_check_time}</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}