import { Bell } from "lucide-react";

import { getReminders } from "../services/storage";

export default function ReminderCard() {
  const reminders = getReminders();

  return (
    <section className="card">
      <h2><Bell size={18} /> Reminders</h2>
      <p>Water every {reminders.water_interval_minutes} minutes.</p>
      <p>Activity every {reminders.activity_interval_minutes} minutes.</p>
      <p>Sleep wind-down at {reminders.sleep_time}.</p>
    </section>
  );
}
