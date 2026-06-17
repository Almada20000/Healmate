import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  HeartHandshake,
  Moon,
  Sparkles,
  Star,
  Wind,
} from "lucide-react";

import Sidebar from "../components/Sidebar";

const STORAGE_KEY = "healmate:wellness-journal";

const moodOptions = [
  { key: "calm", emoji: "🌿", label: "Calm" },
  { key: "energized", emoji: "⚡", label: "Energized" },
  { key: "tired", emoji: "😴", label: "Tired" },
  { key: "stressed", emoji: "💭", label: "Stressed" },
  { key: "anxious", emoji: "🌧️", label: "Anxious" },
  { key: "hopeful", emoji: "☀️", label: "Hopeful" },
];

const prompts = [
  "What helped me feel a little lighter today?",
  "What is one small habit I can do for myself tonight?",
  "What would I say to a friend who feels overwhelmed?",
  "What am I grateful for right now?",
];

const supportCards = [
  {
    title: "Stress support",
    text: "Try a short pause, stretch, or breathe slowly before responding to a stressful moment.",
  },
  {
    title: "Anxiety support",
    text: "Ground yourself with a slow inhale, a longer exhale, and one thing you can see right now.",
  },
  {
    title: "Motivation support",
    text: "Focus on one next step instead of the whole day. Small progress still counts.",
  },
];

export default function WellnessCompanion({ theme, onToggleTheme }) {
  const [selectedMood, setSelectedMood] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.selectedMood || "calm";
    } catch {
      return "calm";
    }
  });
  const [journal, setJournal] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.journal || "";
    } catch {
      return "";
    }
  });
  const [prompt, setPrompt] = useState(prompts[0]);
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ journal, selectedMood })
    );
  }, [journal, selectedMood]);

  const currentMood = useMemo(
    () => moodOptions.find((item) => item.key === selectedMood) || moodOptions[0],
    [selectedMood]
  );

  const saveReflection = () => {
    if (!journal.trim()) {
      setSavedMessage("Add a few words to save your reflection.");
      return;
    }

    setSavedMessage("Reflection saved locally for your next check-in.");
  };

  const rotatePrompt = () => {
    setPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  return (
    <div className="app-shell">
      <Sidebar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="page" id="main-content" tabIndex={-1}>
        <header className="page-header">
          <div>
            <p className="eyebrow">Wellness companion</p>
            <h1>AI Wellness Companion</h1>
            <p>
              A supportive space for mood check-ins, reflection, breathing ideas, and gentle self-care reminders.
            </p>
          </div>
        </header>

        <section className="card wellness-hero-card">
          <div className="wellness-hero-text">
            <p className="wellness-label">Today’s mood</p>
            <h2>
              {currentMood.emoji} {currentMood.label}
            </h2>
            <p>
              This is a supportive guide, not a diagnosis. If you need urgent help, please contact local emergency services.
            </p>
          </div>
          <div className="wellness-hero-actions">
            <button className="primary-button" type="button">
              <Sparkles size={16} /> Mood check-in
            </button>
            <button className="secondary-button" type="button">
              <Wind size={16} /> Breathing tip
            </button>
          </div>
        </section>

        <section className="grid two-column wellness-grid">
          <div className="card">
            <h2><HeartHandshake size={18} /> How are you feeling?</h2>
            <div className="mood-grid">
              {moodOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`mood-pill ${selectedMood === option.key ? "mood-pill-active" : ""}`}
                  onClick={() => setSelectedMood(option.key)}
                >
                  <span>{option.emoji}</span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2><BookOpen size={18} /> Reflection prompt</h2>
            <p className="wellness-prompt">{prompt}</p>
            <div className="wellness-actions-row">
              <button className="secondary-button" type="button" onClick={rotatePrompt}>
                New prompt
              </button>
            </div>
          </div>
        </section>

        <section className="grid wellness-support-grid">
          {supportCards.map((card) => (
            <div className="card wellness-support-card" key={card.title}>
              <div className="wellness-support-icon">
                <Star size={18} />
              </div>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </div>
          ))}
        </section>

        <section className="card wellness-journal-card">
          <h2><Moon size={18} /> Emotional journal</h2>
          <textarea
            className="wellness-textarea"
            rows={5}
            placeholder="Write a few lines about how your day is going..."
            value={journal}
            onChange={(e) => setJournal(e.target.value)}
          />
          <div className="wellness-actions-row">
            <button className="primary-button" type="button" onClick={saveReflection}>
              Save reflection
            </button>
          </div>
          {savedMessage && <p className="status success">{savedMessage}</p>}
        </section>
      </main>
    </div>
  );
}
