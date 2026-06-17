import assert from "node:assert/strict";
import test from "node:test";

import { calculateHealthScore, coachResponse, MEDICAL_DISCLAIMER } from "./healthMetrics.js";

const goals = {
  water_goal: 3000,
  sleep_goal: 8,
  steps_goal: 10000,
  workout_goal: 30,
};

test("health score leaves room for consistency beyond a perfect day", () => {
  const score = calculateHealthScore(
    { water: 5000, sleep: 10, sleepQuality: 100, steps: 20000, workout: 60 },
    goals
  );
  assert.equal(score, 92);
});

test("health score combines hydration sleep quality activity and completion", () => {
  const score = calculateHealthScore(
    { water: 1500, sleep: 4, sleepQuality: 50, steps: 5000, workout: 15 },
    goals
  );
  assert.equal(score, 46);
});

test("coach response always includes medical disclaimer", () => {
  const response = coachResponse(
    "How is my score?",
    { water: 1000, sleep: 5, sleepQuality: 60, steps: 2000 },
    goals
  );
  assert.match(response, /HealMate score/i);
  assert.ok(response.includes(MEDICAL_DISCLAIMER));
});
