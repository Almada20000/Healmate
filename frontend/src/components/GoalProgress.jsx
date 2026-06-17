function ProgressBar({ label, percent }) {
  return (
    <div className="field">
      <label>{label} ({Math.round(percent)}%)</label>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
    </div>
  );
}

export default function GoalProgress({ water, waterGoal, sleep, sleepGoal, steps }) {
  return (
    <section className="card form-row">
      <h2>Goal progress</h2>
      <ProgressBar label="Water" percent={(water / waterGoal) * 100} />
      <ProgressBar label="Sleep" percent={(sleep / sleepGoal) * 100} />
      <ProgressBar label="Steps" percent={(steps / 10000) * 100} />
    </section>
  );
}
