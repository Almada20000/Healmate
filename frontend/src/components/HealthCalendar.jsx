import { CalendarDays } from "lucide-react";

export default function HealthCalendar() {
  const days = Array.from({ length: 30 }, (_, index) => {
    const day = index + 1;
    const completed = day % 5 !== 0;
    return (
      <div className="badge-item" key={day} aria-label={`Day ${day} ${completed ? "completed" : "not completed"}`}>
        {day}
      </div>
    );
  });

  return (
    <section className="card">
      <h2><CalendarDays size={18} /> Health calendar</h2>
      <div className="grid" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {days}
      </div>
    </section>
  );
}
