import { products } from "../data/products";

export function getRecommendations(data) {
  const recommendations = new Map();

  const addRecommendation = (key, scoreBoost = 0) => {
    const product = products[key];
    if (!product) return;
    recommendations.set(key, {
      ...product,
      fitScore: Math.min(product.fitScore + scoreBoost, 99),
    });
  };

  if (data.waterIntake < data.waterGoal * 0.7) {
    addRecommendation("hydration", 4);
  } else if (data.waterIntake < data.waterGoal) {
    addRecommendation("hydration");
  }

  if (data.steps < 5000) {
    addRecommendation("activity", 5);
  } else if (data.steps < 8000) {
    addRecommendation("activity");
  }

  if (data.sleepHours < 7) {
    addRecommendation("sleep", 5);
  }

  if (data.workoutMinutes >= 30) {
    addRecommendation("recovery");
  }

  if (data.healthScore >= 75 || data.workoutMinutes >= 20) {
    addRecommendation("nutrition");
  }

  return Array.from(recommendations.values())
    .sort((first, second) => second.fitScore - first.fitScore)
    .slice(0, 4);
}
