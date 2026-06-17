import { HeartPulse, ShieldCheck, UserRound } from "lucide-react";

import Sidebar from "../components/Sidebar";
import { MEDICAL_DISCLAIMER, calculateHealthScore, calculateStreak, getBadges } from "../services/healthMetrics";
import { getDayEntry, getGoals, getSession } from "../services/storage";

export default function Profile({ theme, onToggleTheme }) {
  const { username, userId } = getSession();
  const entry = getDayEntry();
  const goals = getGoals();
  const score = calculateHealthScore(entry, goals);
  const streak = calculateStreak(goals);
  const badges = getBadges(entry, goals, streak);

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">Profile</p>
            <h1>{username}</h1>
            <p>Welcome back 🌿 Your wellness data is stored locally first for offline reliability.</p>
          </div>
        </header>

        <section className="grid metrics-grid">
          <section className="card metric-card">
            <div className="metric-top"><h3>HealMate score</h3><HeartPulse size={20} /></div>
            <p className="metric-value">{score}/100</p>
            <p>Based on sleep, water, activity, goals, and consistency.</p>
          </section>
          <section className="card metric-card">
            <div className="metric-top"><h3>Streak</h3><ShieldCheck size={20} /></div>
            <p className="metric-value">{streak}</p>
            <p>Days with meaningful goal progress.</p>
          </section>
          <section className="card metric-card">
            <div className="metric-top"><h3>Profile ID</h3><UserRound size={20} /></div>
            <p className="metric-value">{userId || "Local"}</p>
            <p>Offline mode remains available without a network.</p>
          </section>
          <section className="card metric-card">
            <div className="metric-top"><h3>Today</h3><HeartPulse size={20} /></div>
            <p className="metric-value">{entry.date}</p>
            <p>Let's make today count.</p>
          </section>
        </section>

        <section className="grid two-column" style={{ marginTop: "1rem" }}>
          <div className="card">
            <h2>Milestone celebrations</h2>
            <ul className="badge-list">
              {badges.map((badge) => (
                <li className="badge-item" key={badge.title}>
                  <strong>{badge.title}</strong>
                  <p>{badge.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2>Wellness disclaimer</h2>
            <p>{MEDICAL_DISCLAIMER}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
