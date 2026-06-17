import { Flame } from "lucide-react";

import { calculateStreak } from "../services/healthMetrics";
import { getGoals } from "../services/storage";

export default function StreakCard() {
  const streak = calculateStreak(getGoals());

  return (
    <section className="card">
      <h2><Flame size={18} /> Daily streak</h2>
      <p className="metric-value">{streak} days</p>
      <p>Reach at least 75% goal completion to extend the streak.</p>
    </section>
  );
}
