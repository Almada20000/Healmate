import { Scale } from "lucide-react";
import { useMemo, useState } from "react";

export default function BMITracker() {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");

  const bmi = useMemo(() => {
    const kg = Number(weight);
    const cm = Number(height);
    if (!kg || !cm) return null;
    return (kg / ((cm / 100) * (cm / 100))).toFixed(1);
  }, [weight, height]);

  const status = bmi
    ? bmi < 18.5
      ? "Below typical range"
      : bmi < 25
        ? "Typical range"
        : bmi < 30
          ? "Above typical range"
          : "High range"
    : "";

  return (
    <section className="card form-row">
      <h2><Scale size={18} /> BMI calculator</h2>
      <div className="field">
        <label htmlFor="weight">Weight (kg)</label>
        <input id="weight" type="number" min="1" value={weight} onChange={(event) => setWeight(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="height">Height (cm)</label>
        <input id="height" type="number" min="1" value={height} onChange={(event) => setHeight(event.target.value)} />
      </div>
      {bmi && (
        <p className="status">
          BMI {bmi}: {status}. This is a screening number, not a diagnosis.
        </p>
      )}
    </section>
  );
}
