import { Dumbbell, Save } from "lucide-react";
import { useState } from "react";

export default function ActivityTracker({ current, goals, onSave, isSaving }) {
  const [steps, setSteps] = useState(current.steps || 0);
  const [workout, setWorkout] = useState(current.workout || 0);
  const [calories, setCalories] = useState(current.calories || 0);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave({
      steps: Number(steps),
      workout: Number(workout),
      calories: Number(calories),
    });
  };

  return (
    <form className="card form-row" onSubmit={handleSubmit}>
      <div className="metric-top">
        <h2><Dumbbell size={18} /> Activity</h2>
        <span>{Math.max(goals.steps_goal - current.steps, 0)} steps left</span>
      </div>
      <div className="field">
        <label htmlFor="steps">Steps</label>
        <input id="steps" type="number" min="0" max="100000" value={steps} onChange={(event) => setSteps(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="workout">Exercise minutes</label>
        <input id="workout" type="number" min="0" max="1440" value={workout} onChange={(event) => setWorkout(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="calories">Calories</label>
        <input id="calories" type="number" min="0" max="10000" value={calories} onChange={(event) => setCalories(event.target.value)} />
      </div>
      <button className="primary-button" type="submit" disabled={isSaving}>
        <Save size={18} /> Save activity
      </button>
    </form>
  );
}