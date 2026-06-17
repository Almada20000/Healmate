import { Droplets, Plus } from "lucide-react";
import { useState } from "react";

export default function WaterTracker({ current = 0, goal = 3000, onAdd, isSaving }) {
  const [amount, setAmount] = useState(250);
  const remaining = Math.max(goal - current, 0);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (Number(amount) > 0) {
      onAdd(Number(amount));
    }
  };

  return (
    <form className="card form-row" onSubmit={handleSubmit}>
      <div className="metric-top">
        <h2><Droplets size={18} /> Water</h2>
        <span>{remaining} ml left</span>
      </div>
      <div className="progress-track" aria-label="Water progress">
        <div className="progress-fill" style={{ width: `${Math.min((current / goal) * 100, 100)}%` }} />
      </div>
      <div className="field">
        <label htmlFor="waterAmount">Add water in ml</label>
        <input id="waterAmount" type="number" min="1" max="2000" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </div>
      <button className="primary-button" type="submit" disabled={isSaving}>
        <Plus size={18} /> Add water
      </button>
    </form>
  );
}
