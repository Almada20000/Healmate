import { Brain } from "lucide-react";

export default function HealthSummary({ water, sleep, steps, score }) {
  const summary =
    score >= 80
      ? "Your habits are strong today. Keep the routine steady."
      : score >= 60
        ? "Good progress. Hydration, sleep, or movement can still lift the score."
        : "Focus on one small win: water, a walk, or an earlier wind-down.";

  return (
    <section className="card">
      <h2><Brain size={18} /> Health summary</h2>
      <p>{summary}</p>
      <p>Water: {water} ml</p>
      <p>Sleep: {sleep} hours</p>
      <p>Steps: {steps}</p>
      <p>Score: {score}/100</p>
    </section>
  );
}
