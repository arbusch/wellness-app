// Calculate BMI from weight (kg) and height (cm)
function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  return +(weightKg / (heightM * heightM)).toFixed(1);
}

// Classify BMI based on standard ranges
function classifyBMI(bmi) {
  if (bmi === null) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

// Normalize BMI to a 0-100 score (ideal BMI ~22)
function bmiScore(bmi) {
  if (bmi === null) return 0;
  const ideal = 22;
  const maxDiff = 10; // max difference considered
  const diff = Math.min(Math.abs(bmi - ideal), maxDiff);
  return Math.max(0, 100 - (diff / maxDiff) * 100);
}

// Convert activity level (string) to score (example mapping)
function activityScore(activityLevel) {
  if (!activityLevel) return 0;
  const mapping = {
    sedentary: 20,
    light: 50,
    moderate: 75,
    active: 90,
    very_active: 100
  };
  return mapping[activityLevel.toLowerCase()] || 0;
}

// Goal progress score example: 0-100% progress mapped directly
function goalProgressScore(progressPercent) {
  if (typeof progressPercent !== 'number') return 0;
  return Math.min(100, Math.max(0, progressPercent));
}

// Health habits score: input number 0-100 (based on habit consistency)
function habitsScore(habitConsistencyPercent) {
  if (typeof habitConsistencyPercent !== 'number') return 0;
  return Math.min(100, Math.max(0, habitConsistencyPercent));
}

// Aggregate wellness score
function calculateWellnessScore({ bmi, activityLevel, progressPercent, habitConsistency }) {
  const bScore = bmiScore(bmi);
  const aScore = activityScore(activityLevel);
  const gScore = goalProgressScore(progressPercent);
  const hScore = habitsScore(habitConsistency);

  return Math.round(
    bScore * 0.3 +
    aScore * 0.3 +
    gScore * 0.2 +
    hScore * 0.2
  );
}

module.exports = {
  calculateBMI,
  classifyBMI,
  bmiScore,
  activityScore,
  goalProgressScore,
  habitsScore,
  calculateWellnessScore,
};
