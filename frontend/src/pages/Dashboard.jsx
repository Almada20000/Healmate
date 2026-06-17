import { useEffect, useMemo, useState } from "react";
import { Activity, Award, Droplets, HeartPulse, Moon, Target, WifiOff } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import ActivityTracker from "../components/ActivityTracker";
import PDFReport from "../components/PDFReport";
import Sidebar from "../components/Sidebar";
import SleepTracker from "../components/SleepTracker";
import WaterTracker from "../components/WaterTracker";
import api from "../services/api";
import { calculateHealthScore, calculateStreak, getBadges, getGoalCompletion, getInsights, getTrendData } from "../services/healthMetrics";
import { scheduleWellnessReminders, showNotification } from "../services/notifications";
import { postWithOfflineQueue, syncOfflineQueue } from "../services/offlineSync";
import { STEP_SOURCES, syncSteps } from "../services/stepTracking";
import { getDayEntry, getGoals, getMilestones, getOfflineQueue, getReminders, getSession, saveGoals, saveMilestone, todayKey, updateDayEntry } from "../services/storage";
import RecommendedProducts from "../components/RecommendedProducts";
import { getRecommendations } from "../utils/recommendations";

function MetricCard({ title, value, detail, icon, percent }) {
  return (
    <section className="card metric-card">
      <div>
        <div className="metric-top">
          <h3>{title}</h3>
          <span className="icon-tile" aria-hidden="true">{icon}</span>
        </div>
        <p className="metric-value">{value}</p>
        <p>{detail}</p>
      </div>
      {typeof percent === "number" && (
        <div className="progress-track" aria-label={`${title} progress`}>
          <div className="progress-fill" style={{ width: `${Math.min(percent, 100)}%` }} />
        </div>
      )}
    </section>
  );
}

export default function Dashboard({ theme, onToggleTheme }) {
  const { userId, username } = getSession();
  const [entry, setEntry] = useState(() => getDayEntry());
  const [goals, setGoals] = useState(() => getGoals());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [queueCount, setQueueCount] = useState(() => getOfflineQueue().length);
  const [stepSource, setStepSource] = useState(STEP_SOURCES.MANUAL);

  const reminders = useMemo(() => getReminders(), []);
  const completion = useMemo(() => getGoalCompletion(entry, goals), [entry, goals]);
  const score = useMemo(() => calculateHealthScore(entry, goals), [entry, goals]);
  // These were previously recomputed on every render (including re-renders
  // triggered by unrelated state like `message`/`isSaving`), which re-walks
  // 7 and 30 days of localStorage entries and recalculates health scores
  // for each. Memoized on the inputs that actually affect the result.
  const trends = useMemo(() => getTrendData(7, goals), [goals]);
  const monthlyTrends = useMemo(() => getTrendData(30, goals), [goals]);
  const streak = useMemo(() => calculateStreak(goals), [goals]);
  const badges = useMemo(() => getBadges(entry, goals, streak), [entry, goals, streak]);
  const insights = useMemo(() => getInsights(entry, goals), [entry, goals]);

  useEffect(() => {
    let isMounted = true;

    async function loadSummary() {
      setIsLoading(true);
      setError("");
      try {
        const response = await api.get("/summary");
        if (!isMounted) return;
        const data = response.data;
        saveGoals(data.goals);
        setGoals(data.goals);
        const hydratedEntry = updateDayEntry(data.date || todayKey(), {
          water: data.water.total_water,
          sleep: data.sleep.hours,
          sleepQuality: data.sleep.quality || 75,
          steps: data.activity.steps,
          workout: data.activity.workout_minutes,
          calories: data.activity.calories,
        });
        setEntry(hydratedEntry);
        setMessage("Synced with HealMate cloud.");
      } catch {
        if (isMounted) {
          setError("Using offline data. Changes will sync when the API is reachable.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadSummary();

    const handleOnline = async () => {
      const result = await syncOfflineQueue();
      if (!isMounted) return;
      setQueueCount(result.remaining);
      if (result.synced) setMessage(`Synced ${result.synced} offline update${result.synced > 1 ? "s" : ""}.`);
    };

    window.addEventListener("online", handleOnline);
    return () => {
      isMounted = false;
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  const recommendations = useMemo(() => getRecommendations({
    waterIntake: entry.water,
    waterGoal: goals.water_goal,
    steps: entry.steps,
    sleepHours: entry.sleep,
    workoutMinutes: entry.workout,
    healthScore: score,
  }), [entry.sleep, entry.steps, entry.water, entry.workout, goals.water_goal, score]);

  // Automatic step tracking: Health Connect / Apple Health first, on-device sensors as fallback.
  useEffect(() => {
    let isMounted = true;

    const applyStepResult = (result) => {
      if (!isMounted || !result) return;
      setEntry((current) => ({ ...current, steps: result.steps }));
      setStepSource(result.source);
    };

    syncSteps(applyStepResult).then(applyStepResult);

    // Re-check Health Connect / Apple Health periodically while the dashboard is open.
    const interval = setInterval(() => {
      syncSteps(applyStepResult).then(applyStepResult);
    }, 60000);

    return () => {
      isMounted = false;
      clearInterval(interval);
      // Stop the motion-sensor listener when leaving the dashboard so it
      // doesn't keep running (and draining battery) on other pages.
      import("../services/stepTracking").then(({ stopSensorStepFallback }) => {
        stopSensorStepFallback();
      });
    };
  }, []);

  useEffect(() => {
    return scheduleWellnessReminders(reminders, goals);
  }, [goals, reminders]);

  useEffect(() => {
    const milestones = getMilestones();
    const today = todayKey();
    const wins = [
      { key: `${today}:water`, met: entry.water >= goals.water_goal, title: "Hydration milestone", body: "Water goal reached. Small habits. Big results." },
      { key: `${today}:sleep`, met: entry.sleep >= goals.sleep_goal, title: "Rest milestone", body: "Sleep goal reached. Your future self will feel that care." },
      { key: `${today}:activity`, met: entry.steps >= goals.steps_goal, title: "Movement milestone", body: "Step goal reached. Every step forward matters." },
      { key: `${today}:score90`, met: score >= 90, title: "HealMate score milestone", body: "A beautiful wellness day. Let's make today count." },
    ];

    wins.forEach((win) => {
      if (win.met && !milestones[win.key]) {
        saveMilestone(win.key);
        showNotification(win.title, win.body);
      }
    });
  }, [entry, goals, score]);

  const refreshLocal = () => {
    setEntry(getDayEntry());
    setQueueCount(getOfflineQueue().length);
  };

  const saveMutation = async (endpoint, payload, applyLocal) => {
    setIsSaving(true);
    setError("");
    setMessage("");
    applyLocal();
    refreshLocal();
    try {
      const result = await postWithOfflineQueue(endpoint, payload);
      setMessage(result.queued ? "Saved offline. It will sync automatically." : "Saved and synced.");
    } catch {
      setError("Saved locally. Sync is queued until the API is available.");
    } finally {
      setQueueCount(getOfflineQueue().length);
      setIsSaving(false);
    }
  };

  const addWater = (amount) => {
    saveMutation("/water/add", { user_id: userId, amount }, () => {
      updateDayEntry(todayKey(), { water: getDayEntry().water + amount });
    });
  };

  const saveSleep = (hours, quality) => {
    saveMutation("/sleep/add", { user_id: userId, hours, quality }, () => {
      updateDayEntry(todayKey(), { sleep: hours, sleepQuality: quality });
    });
  };

  const saveActivity = ({ steps, workout, calories }) => {
    saveMutation("/activity/add", { user_id: userId, steps, workout_minutes: workout, calories }, () => {
      updateDayEntry(todayKey(), { steps, workout, calories });
      setStepSource(STEP_SOURCES.MANUAL);
    });
  };

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page" id="main-content" tabIndex={-1}>
        <header className="page-header">
          <div>
            <p className="eyebrow">Daily wellness home</p>
            <h1>Welcome back 🌿, {username}</h1>
            <p>Glad you're here 💚 Track hydration, sleep, movement, goals, streaks, and your HealMate Mate in one calm place.</p>
          </div>
          <div className="button-row">
            <PDFReport score={score} water={entry.water} sleep={entry.sleep} steps={entry.steps} />
          </div>
        </header>

        {isLoading && <p className="status" role="status" aria-live="polite">Loading your latest health data...</p>}
        {error && <p className="status error" role="status"><WifiOff size={16} /> {error}</p>}
        {message && <p className="status success" role="status">{message}</p>}
        {queueCount > 0 && <p className="status">{queueCount} offline update{queueCount > 1 ? "s" : ""} waiting to sync.</p>}

        <section className="grid metrics-grid" aria-label="Daily health summary">
          <MetricCard title="HealMate score" value={`${score}/100`} detail={`${completion.overall}% overall goals`} icon={<HeartPulse size={20} />} percent={score} />
          <MetricCard title="Water" value={`${entry.water} ml`} detail={`Goal ${goals.water_goal} ml`} icon={<Droplets size={20} />} percent={completion.water} />
          <MetricCard title="Sleep" value={`${entry.sleep}h`} detail={`${entry.sleepQuality}% quality`} icon={<Moon size={20} />} percent={completion.sleep} />
          <MetricCard title="Activity" value={`${entry.steps}`} detail={`${entry.workout} workout min • ${stepSource}`} icon={<Activity size={20} />} percent={completion.activity} />
        </section>

        <section className="grid tracker-grid" aria-label="Track today's health data">
          <WaterTracker current={entry.water} goal={goals.water_goal} onAdd={addWater} isSaving={isSaving} />
          <SleepTracker current={entry.sleep} quality={entry.sleepQuality} goal={goals.sleep_goal} onSave={saveSleep} isSaving={isSaving} />
          <ActivityTracker current={entry} goals={goals} onSave={saveActivity} isSaving={isSaving} />
        </section>

        <RecommendedProducts recommendations={recommendations} />

        <section className="grid two-column" style={{ marginTop: "1rem" }}>
          <div className="card">
            <h2>Weekly trends</h2>
            <div className="chart-frame">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="sleep" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h2><Target size={18} /> Goal completion</h2>
            {Object.entries(completion).map(([label, value]) => (
              <div key={label} className="field">
                <label>{label.replace("_", " ")}: {value}%</label>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${value}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid two-column" style={{ marginTop: "1rem" }}>
          <div className="card">
            <h2>HealMate Mate insights</h2>
            <ul className="insight-list">
              {insights.map((insight) => <li className="insight-item" key={insight}>{insight}</li>)}
            </ul>
          </div>

          <div className="card">
            <h2><Award size={18} /> Achievements and streak</h2>
            <p className="metric-value">{streak} day{streak === 1 ? "" : "s"}</p>
            <ul className="badge-list">
              {badges.map((badge) => (
                <li className="badge-item" key={badge.title}>
                  <strong>{badge.title}</strong>
                  <p>{badge.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Monthly improvement</h2>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" hide />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="score" stroke="var(--success)" fill="var(--success)" fillOpacity={0.16} />
                <Area type="monotone" dataKey="steps" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.08} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p>Reminder plan: water every {reminders.water_interval_minutes} minutes, activity every {reminders.activity_interval_minutes} minutes, sleep wind-down at {reminders.sleep_time}.</p>
        </section>
      </main>
    </div>
  );
}