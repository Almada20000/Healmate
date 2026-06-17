import { BarChart3, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Sidebar from "../components/Sidebar";
import { getTrendData } from "../services/healthMetrics";
import { getEntries, getGoals } from "../services/storage";

export default function Analytics({ theme, onToggleTheme }) {
  const goals = getGoals();
  const weekly = getTrendData(7, goals);
  const monthly = getTrendData(30, goals);
  const hasEntries = Object.keys(getEntries()).length > 0;

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">Analytics</p>
            <h1>Weekly reports</h1>
            <p>Review weekly charts, monthly changes, and supportive wellness patterns.</p>
          </div>
        </header>

        {!hasEntries && (
          <div className="empty-state">
            <p>Log water, sleep, or activity on the dashboard to start building analytics.</p>
          </div>
        )}

        <section className="grid two-column">
          <div className="card">
            <h2><TrendingUp size={18} /> Weekly HealMate score</h2>
            <div className="chart-frame">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weekly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Area dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2><BarChart3 size={18} /> Weekly habits</h2>
            <div className="chart-frame">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="water" fill="var(--primary)" name="Water ml" />
                  <Bar dataKey="sleep" fill="var(--accent)" name="Sleep h" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Monthly trend analysis</h2>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" hide />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area dataKey="score" stroke="var(--success)" fill="var(--success)" fillOpacity={0.15} />
                <Area dataKey="steps" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.08} />
                <Area dataKey="calories" stroke="var(--warning)" fill="var(--warning)" fillOpacity={0.08} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </main>
    </div>
  );
}
