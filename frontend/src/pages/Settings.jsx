import { Bell, Clock, Eye, Pill, Save, Smartphone, Type, Utensils, Volume2, Wifi } from "lucide-react";
import { useEffect, useState } from "react";

import BMITracker from "../components/BMITracker";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { getNativeCapabilities } from "../services/nativeCapabilities";
import { requestNotificationPermission, scheduleNativeReminders, scheduleWellnessReminders } from "../services/notifications";
import { getGoals, getReminders, saveGoals, saveReminders } from "../services/storage";
import { applyContrast, applyFontSize, getA11yPreferences } from "../hooks/useAccessibility";
import { speak, voiceCapabilities } from "../services/voice";

function Toggle({ id, label, checked, onChange, description }) {
  return (
    <div className="toggle-row">
      <div>
        <span id={`${id}-label`} className="toggle-label">{label}</span>
        {description && (
          <p id={`${id}-description`} className="toggle-description">{description}</p>
        )}
      </div>

      <button
        id={id}
        type="button"
        className={"toggle-switch" + (checked ? " toggle-on" : "")}
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-description` : undefined}
      >
        <div className="toggle-thumb" />
      </button>
    </div>
  );
}


export default function Settings({ theme, onToggleTheme }) {
  const [goals, setGoals] = useState(() => getGoals());
  const [reminders, setReminders] = useState(() => getReminders());
  const [a11y, setA11y] = useState(() => getA11yPreferences());
  const [capabilities, setCapabilities] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    getNativeCapabilities().then((r) => { if (mounted) setCapabilities(r); });
    return () => { mounted = false; };
  }, []);

  const setGoal = (key, value) => setGoals((g) => ({ ...g, [key]: Number(value) }));

  const setReminder = (key, value) =>
    setReminders((r) => ({ ...r, [key]: key.includes("minutes") ? Number(value) : value }));

  const setToggle = (key, value) =>
    setReminders((r) => ({ ...r, [key]: value }));

  const setMedicineTime = (index, value) => {
    const times = [...(reminders.medicine_times || ["08:00", "20:00"])];
    times[index] = value;
    setReminders((r) => ({ ...r, medicine_times: times }));
  };

  const addMedicineTime = () => {
    const times = [...(reminders.medicine_times || [])];
    if (times.length < 4) {
      times.push("12:00");
      setReminders((r) => ({ ...r, medicine_times: times }));
    }
  };

  const removeMedicineTime = (index) => {
    const times = [...(reminders.medicine_times || [])].filter((_, i) => i !== index);
    setReminders((r) => ({ ...r, medicine_times: times }));
  };

  const handleFontSize = (size) => {
    setA11y((prev) => ({ ...prev, fontSize: size }));
    applyFontSize(size);
  };

  const handleContrast = (mode) => {
    setA11y((prev) => ({ ...prev, contrast: mode }));
    applyContrast(mode);
  };

  const saveSettings = async () => {
    setStatus(""); setError("");
    saveGoals(goals);
    saveReminders(reminders);

    try {
      await api.put("/goals", goals);
      await api.put("/reminders", reminders);
      setStatus("Settings saved and synced.");
    } catch {
      setStatus("Settings saved locally. They'll apply right away.");
    }
  };

  const enableNotifications = async () => {
    setStatus("");
    setError("");

    const permission = await requestNotificationPermission();
    if (permission !== "granted") {
      setError("Notifications are not enabled yet. You can still use the in-app reminders.");
      return;
    }

    const isWebPlatform = typeof window !== "undefined" && window.Capacitor?.getPlatform?.() === "web";
    const result = isWebPlatform
      ? { scheduled: false, count: 0 }
      : await scheduleNativeReminders(reminders, goals);

    scheduleWellnessReminders(reminders, goals);

    if (result.scheduled) {
      setStatus(`${result.count} smart reminders scheduled on your device.`);
    } else if (isWebPlatform) {
      setStatus("Notifications enabled. HealMate will use in-app reminders while the app is open.");
    } else {
      setStatus("Notifications enabled. HealMate will keep using in-app reminders if device scheduling is unavailable.");
    }
  };

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page" id="main-content" tabIndex={-1}>
        <header className="page-header">
          <div>
            <p className="eyebrow">Settings</p>
            <h1>Personalize HealMate</h1>
            <p>Set your goals, reminders, accessibility options, and notification preferences.</p>
          </div>
        </header>

        {status && <p className="status success" role="status" aria-live="polite">{status}</p>}
        {error && <p className="status error" role="alert">{error}</p>}

        {/* Goals */}
        <section className="card form-row" style={{ marginBottom: "1rem" }} aria-labelledby="goals-heading">
          <h2 id="goals-heading">Daily goals</h2>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(12rem, 1fr))", gap: "0.75rem" }}>
            <div className="field">
              <label htmlFor="waterGoal">Water goal (ml)</label>
              <input id="waterGoal" type="number" min="500" max="6000" value={goals.water_goal} onChange={(e) => setGoal("water_goal", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="sleepGoal">Sleep goal (hours)</label>
              <input id="sleepGoal" type="number" min="4" max="12" step="0.25" value={goals.sleep_goal} onChange={(e) => setGoal("sleep_goal", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="stepsGoal">Steps goal</label>
              <input id="stepsGoal" type="number" min="1000" max="30000" value={goals.steps_goal} onChange={(e) => setGoal("steps_goal", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="workoutGoal">Exercise minutes goal</label>
              <input id="workoutGoal" type="number" min="0" max="240" value={goals.workout_goal} onChange={(e) => setGoal("workout_goal", e.target.value)} />
            </div>
          </div>
          <button className="primary-button" type="button" onClick={saveSettings} style={{ marginTop: "0.5rem" }}>
            <Save size={18} aria-hidden="true" /> Save settings
          </button>
        </section>

        <div className="grid two-column">

          {/* Water & Activity */}
          <section className="card form-row" aria-labelledby="water-heading">
            <h2 id="water-heading"><Bell size={18} aria-hidden="true" /> Water and activity</h2>
            <Toggle id="waterEnabled" label="Water reminders" description="Reminds you to drink water throughout the day" checked={reminders.water_reminders_enabled ?? true} onChange={(v) => setToggle("water_reminders_enabled", v)} />
            {(reminders.water_reminders_enabled ?? true) && (
              <div className="field">
                <label htmlFor="waterInterval">Remind me every (minutes)</label>
                <input id="waterInterval" type="number" min="30" max="480" value={reminders.water_interval_minutes} onChange={(e) => setReminder("water_interval_minutes", e.target.value)} />
              </div>
            )}
            <Toggle id="activityEnabled" label="Activity reminders" description="Encourages movement when you've been sitting too long" checked={reminders.activity_reminders_enabled ?? true} onChange={(v) => setToggle("activity_reminders_enabled", v)} />
            {(reminders.activity_reminders_enabled ?? true) && (
              <div className="field">
                <label htmlFor="activityInterval">Remind me every (minutes)</label>
                <input id="activityInterval" type="number" min="30" max="480" value={reminders.activity_interval_minutes} onChange={(e) => setReminder("activity_interval_minutes", e.target.value)} />
              </div>
            )}
          </section>

          {/* Sleep & Goals */}
          <section className="card form-row" aria-labelledby="sleep-heading">
            <h2 id="sleep-heading"><Clock size={18} aria-hidden="true" /> Sleep and daily check</h2>
            <Toggle id="sleepEnabled" label="Sleep wind-down reminder" description="Reminds you to wind down before your target bedtime" checked={reminders.sleep_reminders_enabled ?? true} onChange={(v) => setToggle("sleep_reminders_enabled", v)} />
            {(reminders.sleep_reminders_enabled ?? true) && (
              <div className="field">
                <label htmlFor="sleepTime">Wind-down reminder time</label>
                <input id="sleepTime" type="time" value={reminders.sleep_time} onChange={(e) => setReminder("sleep_time", e.target.value)} />
              </div>
            )}
            <div className="field">
              <label htmlFor="goalTime">Daily goal check time</label>
              <input id="goalTime" type="time" value={reminders.goal_check_time} onChange={(e) => setReminder("goal_check_time", e.target.value)} />
            </div>
          </section>

          {/* Meals */}
          <section className="card form-row" aria-labelledby="meal-heading">
            <h2 id="meal-heading"><Utensils size={18} aria-hidden="true" /> Meal reminders</h2>
            <Toggle id="mealEnabled" label="Meal reminders" description="Friendly nudges at breakfast, lunch, and dinner time" checked={reminders.meal_reminders_enabled ?? true} onChange={(v) => setToggle("meal_reminders_enabled", v)} />
            {(reminders.meal_reminders_enabled ?? true) && (
              <>
                <div className="field">
                  <label htmlFor="breakfastTime">Breakfast time</label>
                  <input id="breakfastTime" type="time" value={reminders.breakfast_time || "08:00"} onChange={(e) => setReminder("breakfast_time", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="lunchTime">Lunch time</label>
                  <input id="lunchTime" type="time" value={reminders.lunch_time || "13:00"} onChange={(e) => setReminder("lunch_time", e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="dinnerTime">Dinner time</label>
                  <input id="dinnerTime" type="time" value={reminders.dinner_time || "19:00"} onChange={(e) => setReminder("dinner_time", e.target.value)} />
                </div>
              </>
            )}
          </section>

          {/* Medicine */}
          <section className="card form-row" aria-labelledby="medicine-heading">
            <h2 id="medicine-heading"><Pill size={18} aria-hidden="true" /> Medicine reminders</h2>
            <Toggle id="medicineEnabled" label="Medicine reminders" description="Daily reminders to take your medicine on time" checked={reminders.medicine_reminders_enabled ?? false} onChange={(v) => setToggle("medicine_reminders_enabled", v)} />
            {(reminders.medicine_reminders_enabled) && (
              <>
                <div className="field">
                  <label htmlFor="medicineName">Medicine name (optional)</label>
                  <input id="medicineName" type="text" placeholder="e.g. Metformin" value={reminders.medicine_name || ""} onChange={(e) => setReminder("medicine_name", e.target.value)} />
                </div>
                <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
                  <legend style={{ color: "var(--muted)", fontSize: "0.9rem", fontWeight: 700, marginBottom: "0.4rem" }}>Reminder times</legend>
                  {(reminders.medicine_times || ["08:00"]).map((time, i) => (
                    <div key={i} style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "0.4rem" }}>
                      <input
                        type="time"
                        value={time}
                        aria-label={"Medicine reminder time " + (i + 1)}
                        onChange={(e) => setMedicineTime(i, e.target.value)}
                        style={{ flex: 1, border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "0.7rem", background: "var(--surface-3)", color: "var(--text)" }}
                      />
                      {(reminders.medicine_times || []).length > 1 && (
                        <button className="ghost-button" type="button" onClick={() => removeMedicineTime(i)} aria-label={"Remove time " + (i + 1)} style={{ minHeight: "2.4rem", padding: "0 0.6rem" }}>✕</button>
                      )}
                    </div>
                  ))}
                  {(reminders.medicine_times || []).length < 4 && (
                    <button className="secondary-button" type="button" onClick={addMedicineTime}>+ Add time</button>
                  )}
                </fieldset>
              </>
            )}
          </section>
        </div>

        {/* Voice */}
        <section className="card form-row" style={{ marginTop: "1rem" }} aria-labelledby="voice-heading">
          <h2 id="voice-heading"><Volume2 size={18} aria-hidden="true" /> Voice and notifications</h2>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))", gap: "0.75rem" }}>
            <Toggle id="voiceReminders" label="Speak reminders aloud" description="Reminders are read out loud using text-to-speech" checked={reminders.voice_reminders_enabled ?? true} onChange={(v) => setToggle("voice_reminders_enabled", v)} />
            <Toggle id="morningBriefing" label="Morning health briefing" description="Spoken summary of your sleep, steps, and water each morning" checked={reminders.morning_briefing_enabled ?? true} onChange={(v) => setToggle("morning_briefing_enabled", v)} />
          </div>
          <div className="button-row" style={{ marginTop: "0.75rem" }}>
            <button className="secondary-button" type="button" onClick={enableNotifications}>
              <Bell size={18} aria-hidden="true" /> Enable device notifications
            </button>
            <button className="secondary-button" type="button" onClick={() => speak("Hello! HealMate voice reminders are working correctly.")}>
              <Volume2 size={18} aria-hidden="true" /> Test voice
            </button>
            <button className="primary-button" type="button" onClick={saveSettings}>
              <Save size={18} aria-hidden="true" /> Save all settings
            </button>
          </div>
        </section>

        {/* Accessibility */}
        <section className="card form-row" style={{ marginTop: "1rem" }} aria-labelledby="a11y-heading">
          <h2 id="a11y-heading"><Eye size={18} aria-hidden="true" /> Accessibility</h2>

          <div className="field">
            <label htmlFor="fontSize">Text size</label>
            <div className="a11y-option-group" role="group" aria-label="Text size options">
              {[
                { value: "small", label: "Small" },
                { value: "normal", label: "Normal" },
                { value: "large", label: "Large" },
                { value: "xlarge", label: "Extra large" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={"a11y-option-btn" + (a11y.fontSize === opt.value ? " a11y-option-active" : "")}
                  onClick={() => handleFontSize(opt.value)}
                  aria-pressed={a11y.fontSize === opt.value}
                >
                  <Type size={14} aria-hidden="true" /> {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field" style={{ marginTop: "0.75rem" }}>
            <label>Colour and contrast</label>
            <div className="a11y-option-group" role="group" aria-label="Contrast options">
              {[
                { value: "normal", label: "Normal" },
                { value: "high", label: "High contrast" },
                { value: "dim", label: "Dim (softer)" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={"a11y-option-btn" + (a11y.contrast === opt.value ? " a11y-option-active" : "")}
                  onClick={() => handleContrast(opt.value)}
                  aria-pressed={a11y.contrast === opt.value}
                >
                  <Eye size={14} aria-hidden="true" /> {opt.label}
                </button>
              ))}
            </div>
          </div>

          <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
            HealMate also respects your device's system font size and reduced-motion preferences automatically.
          </p>
        </section>

        {/* Device info */}
        <div className="grid two-column" style={{ marginTop: "1rem" }}>
          <BMITracker />
          <section className="card" aria-labelledby="device-heading">
            <h2 id="device-heading"><Smartphone size={18} aria-hidden="true" /> Device integrations</h2>
            {!capabilities ? (
              <p className="status" aria-busy="true">Checking device support...</p>
            ) : (
              <ul className="insight-list" role="list">
                <li className="insight-item"><strong>{capabilities.platform}</strong><p>{capabilities.deviceInfo.model || "Device info available"}</p></li>
                <li className="insight-item"><strong><Wifi size={16} aria-hidden="true" /> Network</strong><p>{capabilities.networkStatus.connected ? "Online" : "Offline"} via {capabilities.networkStatus.connectionType}</p></li>
                {capabilities.sensors.map((sensor) => (
                  <li className="insight-item" key={sensor.name}>
                    <strong>{sensor.available ? "Ready" : "Fallback"}: {sensor.name}</strong>
                    <p>{sensor.detail}</p>
                  </li>
                ))}
                <li className="insight-item">Text-to-speech: {voiceCapabilities.textToSpeech ? "available" : "not available"}</li>
                <li className="insight-item">Speech recognition: {voiceCapabilities.speechRecognition ? "available" : "not available"}</li>
              </ul>
            )}
          </section>
        </div>

      </main>
    </div>
  );
}
