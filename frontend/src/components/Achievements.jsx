import { Award } from "lucide-react";

import { getBadges } from "../services/healthMetrics";
import { getGoals } from "../services/storage";

export default function Achievements({ water, sleep, steps }) {
  const goals = getGoals();
  const badges = getBadges({ water, sleep, steps, sleepQuality: 75 }, goals, 0);

  return (
    <section className="card">
      <h2><Award size={18} /> Achievements</h2>
      <ul className="badge-list">
        {badges.map((badge) => (
          <li className="badge-item" key={badge.title}>
            <strong>{badge.title}</strong>
            <p>{badge.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
