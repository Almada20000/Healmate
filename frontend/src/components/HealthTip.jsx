import { Lightbulb } from "lucide-react";

export default function HealthTip() {
  const tips = [
    "Drink water steadily throughout the day.",
    "Aim for a consistent sleep and wake time.",
    "Take a short walk after long sitting blocks.",
    "Stretch for a few minutes before your first screen-heavy task.",
    "Reduce bright screens during your wind-down window.",
  ];
  const tip = tips[new Date().getDate() % tips.length];

  return (
    <section className="card">
      <h2><Lightbulb size={18} /> Health tip of the day</h2>
      <p>{tip}</p>
    </section>
  );
}
