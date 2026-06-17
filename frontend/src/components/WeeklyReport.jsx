export default function WeeklyReport({ score, water, sleep, steps }) {
  const status = score >= 90 ? "Excellent" : score >= 70 ? "Good" : "Needs attention";

  return (
    <section className="card">
      <h2>Weekly health report</h2>
      <p>Health score: {score}/100</p>
      <p>Water logged: {water} ml</p>
      <p>Sleep logged: {sleep} hours</p>
      <p>Steps logged: {steps}</p>
      <p className="status">Status: {status}</p>
    </section>
  );
}
