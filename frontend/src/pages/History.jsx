import { CalendarDays, Droplets, Moon, Footprints } from "lucide-react";

import Sidebar from "../components/Sidebar";
import { calculateHealthScore, getDateRange } from "../services/healthMetrics";
import { getDayEntry, getGoals } from "../services/storage";

export default function History({ theme, onToggleTheme }) {
  const goals = getGoals();
  const rows = getDateRange(30)
    .map((date) => {
      const entry = getDayEntry(date);
      return { ...entry, score: calculateHealthScore(entry, goals) };
    })
    .reverse();

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">History</p>
            <h1>Your last 30 days</h1>
            <p>Review the daily patterns that shape your HealMate score.</p>
          </div>
        </header>

        <section className="card">
          <h2><CalendarDays size={18} /> Daily wellness log</h2>
          <div className="history-table" role="table" aria-label="Thirty day wellness history">
            <div className="history-row history-head" role="row">
              <span role="columnheader">Date</span>
              <span role="columnheader">Score</span>
              <span role="columnheader"><Droplets size={16} aria-hidden="true" /> Water</span>
              <span role="columnheader"><Moon size={16} aria-hidden="true" /> Sleep</span>
              <span role="columnheader"><Footprints size={16} aria-hidden="true" /> Steps</span>
            </div>
            {rows.map((row) => (
              <div className="history-row" role="row" key={row.date}>
                <span role="cell">{row.date}</span>
                <strong role="cell">{row.score}</strong>
                <span role="cell">{row.water} ml</span>
                <span role="cell">{row.sleep}h</span>
                <span role="cell">{row.steps}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}