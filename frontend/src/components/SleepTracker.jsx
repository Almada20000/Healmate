import { Moon, Save } from "lucide-react";
import { useState } from "react";

export default function SleepTracker({ current = 0, quality = 75, goal = 8, onSave, isSaving }) {
  const [hours, setHours] = useState(current || 7.5);
  const [sleepQuality, setSleepQuality] = useState(quality || 75);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(Number(hours), Number(sleepQuality));
  };

  return (
    <form className="card form-row" onSubmit={handleSubmit}>
      <div className="metric-top">
        <h2><Moon size={18} /> Sleep</h2>
        <span>Target {goal}h</span>
      </div>
      <div className="field">
        <label htmlFor="sleepHours">Hours slept</label>
        <input id="sleepHours" type="number" min="0" max="24" step="0.25" value={hours} onChange={(event) => setHours(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sleepQuality">Sleep quality: {sleepQuality}%</label>
        <input id="sleepQuality" type="range" min="0" max="100" value={sleepQuality} onChange={(event) => setSleepQuality(event.target.value)} />
      </div>
      <button className="primary-button" type="submit" disabled={isSaving}>
        <Save size={18} /> Save sleep
      </button>
    </form>
  );
}
