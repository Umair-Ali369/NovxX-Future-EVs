const Calculator = require("../Models/Calculator");
const User = require("../Models/User");
const { getPriceDefaults } = require("../Config/prices");

const VEHICLE_MULTIPLERS = {
  sedan: 1.0,
  suv: 0.9,
  compact_ev: 1.1,
  hatchback: 1.05,
  truck: 0.8,
};

// ---- Assumptions (shown to the user in the results) ----
const CONDITION_FACTOR = { city: 1.1, highway: 0.9, mixed: 0.95 };
const STYLE_FACTOR = { eco: 1.1, normal: 1.0, aggressive: 0.85 };
const TERRAIN_FACTOR = { flat: 1.0, hilly: 0.9, mountainous: 0.75 };
const PASSENGER_KG = 75; // average adult
const RANGE_LOSS_PER_100KG = 0.01; // about 1% range per 100 kg extra weight
const MIN_WEIGHT_FACTOR = 0.8; // extra weight never costs more than 20%
const MAX_RANGE_VS_RATED = 1.1; // estimate never above 110% of rated range
const CHARGING_EFFICIENCY = 0.9; // about 10% of grid energy is lost while charging

const EFFICIENCY_SCORE = { Low: 1, Moderate: 2, High: 3 };
const STRESS_SCORE = { Low: 1, Moderate: 2, High: 3 };
// Efficiency = how much of the rated range you keep in these conditions.
//   85% or more  -> High
//   65% - 85%    -> Moderate
//   below 65%    -> Low
// Returns "Moderate" when there is no rated range to compare (0% battery).
const efficiencyRating = (estimatedRange, ratedRange) => {
  if (!(ratedRange > 0)) return "Moderate";
  const ratio = estimatedRange / ratedRange;
  if (ratio >= 0.85) return "High";
  if (ratio >= 0.65) return "Moderate";
  return "Low";
};
exports.efficiencyRating = efficiencyRating;

exports.evCalculator = async (req, res) => {
  try {
    let {
      batteryPercent,
      fullRange,
      DrivingCondition,
      acUsage,
      passengers,
      insights,
      batterySize,
      temperature,
      drivingStyle,
      vehicleLoad,
      terrainType,
      vehicleType,
    } = req.body;

    // ---- Normalize numeric inputs ----
    const isEmpty = (v) => v === undefined || v === null || v === "";
    batteryPercent = Number(batteryPercent);
    fullRange = Number(fullRange);
    passengers = Number(passengers) || 0;
    batterySize = isEmpty(batterySize) ? NaN : Number(batterySize);
    temperature = isEmpty(temperature) ? NaN : Number(temperature);
    vehicleLoad = Number(vehicleLoad) || 0;

    // ---- Fill missing options from the user's profile (before any maths) ----
    if (req.user?.id) {
      const userProfile = await User.findById(req.user.id).select(
        "vehicleType preferredDrivingStyle preferredDrivingCondition",
      );
      if (!vehicleType) vehicleType = userProfile?.vehicleType;
      if (!drivingStyle)
        drivingStyle = userProfile?.preferredDrivingStyle || "normal";
      if (!DrivingCondition)
        DrivingCondition = userProfile?.preferredDrivingCondition || "mixed";
    }

    // "Rated" range = what the battery level would give under ideal conditions
    const ratedRange = (batteryPercent / 100) * fullRange;

    // Every condition is a multiplier. Together they make the "range factor".
    const conditionFactor = CONDITION_FACTOR[DrivingCondition] ?? 1;
    const styleFactor = STYLE_FACTOR[drivingStyle] ?? 1;
    const terrainFactor = TERRAIN_FACTOR[terrainType] ?? 1;
    const vehicleFactor = VEHICLE_MULTIPLERS[vehicleType] ?? 1;

    // EV batteries lose efficiency in extreme cold/heat
    let temperatureFactor = 1.0;
    if (temperature < 0) temperatureFactor = 0.75;
    else if (temperature < 10) temperatureFactor = 0.9;
    else if (temperature > 35) temperatureFactor = 0.9;

    const acFactor = acUsage ? 0.85 : 1;

    // Extra weight costs a percentage of range, so it scales with the battery level.
    // The first person (driver) is already part of the rated range.
    const extraWeightKg =
      Math.max(passengers - 1, 0) * PASSENGER_KG + vehicleLoad;
    const weightFactor = Math.max(
      MIN_WEIGHT_FACTOR,
      1 - (extraWeightKg / 100) * RANGE_LOSS_PER_100KG,
    );

    // Good conditions can help, but only up to the cap.
    const rawFactor =
      conditionFactor *
      styleFactor *
      terrainFactor *
      vehicleFactor *
      temperatureFactor *
      acFactor *
      weightFactor;
    const rangeFactor = Math.min(rawFactor, MAX_RANGE_VS_RATED);
    const capApplied = rawFactor > MAX_RANGE_VS_RATED;
    const baseRange = Math.max(ratedRange * rangeFactor, 0);

    // ---- Sanity check on the inputs ----
    // Battery size and full range together imply a consumption figure.
    const warnings = [];
    const ratedConsumption =
      batterySize > 0 && fullRange > 0 ? (batterySize / fullRange) * 100 : NaN;
    if (
      Number.isFinite(ratedConsumption) &&
      (ratedConsumption < 8 || ratedConsumption > 35)
    ) {
      warnings.push(
        `Your battery size and full range imply ${ratedConsumption.toFixed(0)} kWh/100km. Most EVs use about 12-25. Please double-check both values.`,
      );
    }

    // ---- Efficiency Logic ----
    // Compares the estimated range with the "rated" range for the same battery
    // level, so it measures driving conditions, NOT how full the battery is.
    const efficiency = efficiencyRating(baseRange, ratedRange);

    // ---- Energy Consumption Estimate (kWh per 100km) ----
    // Rated consumption (battery size / full range) divided by the range factor.
    // It does not depend on how full the battery is.
    let energyConsumption = 0;
    if (batterySize > 0 && fullRange > 0 && rangeFactor > 0) {
      energyConsumption = ((batterySize / fullRange) * 100) / rangeFactor;
    }

    // ---- Cost: electric vs petrol (all prices can be changed by the user) ----
    const defaults = getPriceDefaults();
    const pick = (value, fallback) => {
      const n = Number(value);
      return !isEmpty(value) && Number.isFinite(n) && n > 0 ? n : fallback;
    };
    const round2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
    const electricityPrice = pick(req.body.electricityPrice, defaults.electricityPrice);
    const petrolPrice = pick(req.body.petrolPrice, defaults.petrolPrice);
    const petrolKmPerL = pick(req.body.petrolKmPerL, defaults.petrolKmPerL);
    const monthlyKm = pick(req.body.monthlyKm, defaults.monthlyKm);

    // Energy taken from the wall is higher than energy stored in the battery
    const evCostPer100km =
      energyConsumption > 0
        ? (energyConsumption / CHARGING_EFFICIENCY) * electricityPrice
        : null;
    const petrolCostPer100km = (100 / petrolKmPerL) * petrolPrice;
    const savingPer100km =
      evCostPer100km === null ? null : petrolCostPer100km - evCostPer100km;

    const cost = {
      electricityPrice,
      petrolPrice,
      petrolKmPerL,
      monthlyKm,
      usableEnergyKwh:
        batterySize > 0 ? round2((batterySize * batteryPercent) / 100) : null,
      evCostPer100km: round2(evCostPer100km),
      evCostPerKm: round2(evCostPer100km === null ? null : evCostPer100km / 100),
      fullChargeCost:
        batterySize > 0
          ? round2((batterySize / CHARGING_EFFICIENCY) * electricityPrice)
          : null,
      petrolCostPer100km: round2(petrolCostPer100km),
      savingPer100km: round2(savingPer100km),
      savingPercent:
        savingPer100km === null
          ? null
          : round2((savingPer100km / petrolCostPer100km) * 100),
      monthlySaving:
        savingPer100km === null
          ? null
          : round2((savingPer100km / 100) * monthlyKm),
      pricesUpdated: defaults.updated,
    };

    // Everything the estimate was based on, so the user can see it
    const f3 = (v) => Math.round(v * 1000) / 1000;
    const assumptions = {
      isEstimate: true,
      ratedRange: round2(ratedRange),
      rangeFactor: f3(rangeFactor),
      capApplied,
      maxVsRated: MAX_RANGE_VS_RATED,
      vehicleType: vehicleType || null,
      factors: {
        drivingCondition: conditionFactor,
        drivingStyle: styleFactor,
        terrain: terrainFactor,
        vehicleType: vehicleFactor,
        temperature: temperatureFactor,
        ac: acFactor,
        extraWeight: f3(weightFactor),
      },
      extraWeightKg,
      passengerKg: PASSENGER_KG,
      chargingEfficiency: CHARGING_EFFICIENCY,
    };

    // ---- Battery Stress Level ----
    // Score factors: aggressive driving, AC usage, extreme temps, heavy load, terrain
    let stressScore = 0;
    if (drivingStyle === "aggressive") stressScore += 2;
    if (acUsage) stressScore += 1;
    if (temperature < 0 || temperature > 35) stressScore += 2;
    if (terrainType === "mountainous") stressScore += 2;
    if (terrainType === "hilly") stressScore += 1;
    if (vehicleLoad > 100) stressScore += 1;
    if (passengers > 4) stressScore += 1;

    let batteryStress = "Low";
    if (stressScore >= 5) batteryStress = "High";
    else if (stressScore >= 2) batteryStress = "Moderate";

    // Smart insights logics Level 1
    insights = [];
    if (acUsage === true) insights.push("AC usage reduces range by about 15%.");
    if (DrivingCondition === "city")
      insights.push("City driving improves efficiency.");
    if (DrivingCondition === "highway")
      insights.push("Highway driving reduces efficiency slightly.");
    if (drivingStyle === "aggressive")
      insights.push(
        "Aggressive driving increases battery stress and reduces range..",
      );
    if (drivingStyle === "eco")
      insights.push("Eco driving is helping you get the most range.");
    if (terrainType === "mountainous")
      insights.push(
        "Mountainous terrain significantly increases energy consumption.",
      );
    if (terrainType === "hilly")
      insights.push("Hilly terrain moderately increases energy consumption.");
    if (temperature < 0)
      insights.push("Very cold temperatures reduce battery performance.");
    if (temperature > 35)
      insights.push("High temperatures can increase battery stress.");
    if (passengers > 4) insights.push("A full car reduces efficiency.");
    if (vehicleLoad > 100)
      insights.push("Extra cargo weight reduces range.");
    if (vehicleType == "suv")
      insights.push("SUV body type reduces range by about 10% compared to a sedan.");
    if (vehicleType == "truck")
      insights.push(
        "Truck body type reduces range by about 20% because of higher weight.",
      );
    if (vehicleType == "compact_ev")
      insights.push("Compact EV body type gives about 10% better range.");

    // ---- Save to DB ----
    const calculate = await Calculator.create({
      userId: req.user?.id,
      batteryPercent,
      fullRange,
      DrivingCondition,
      driving_style: drivingStyle,
      terrain_type: terrainType,
      acUsage,
      passengers,
      finalRange: baseRange,
      efficiency,
      batteryStress,
      energyConsumption,
      temperature: Number.isFinite(temperature) ? temperature : undefined,
      vehicle_load: vehicleLoad,
      battery_size: Number.isFinite(batterySize) ? batterySize : undefined,
      vehicleType,
    });

    // Level 2 smart insights
    const smartInsights = await generateSmartInsights({
      userId: req.user?.id,
      current: {
        finalRange: baseRange,
        efficiency,
        batteryStress,
        temperature,
        drivingStyle,
        energyConsumption,
        excluded: calculate._id,
      },
    });

    res.status(200).json({
      range: calculate.finalRange.toFixed(1),
      efficiency: calculate.efficiency,
      batteryUsage: calculate.batteryPercent,
      drivingCondition: calculate.DrivingCondition,
      drivingStyle: calculate.driving_style,
      TerrainType: calculate.terrain_type,
      batteryStress: calculate.batteryStress,
      energyConsumption: calculate.energyConsumption.toFixed(2),
      insights: [...insights, ...smartInsights],
      warnings,
      cost,
      assumptions,
    });
  } catch (error) {
    console.error("Calculator error:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Level 2 Smart Insight Engine
// Compares current calculation against user's
// recent history to surface trend-based insights.
// Logic-based only — no AI/ML.

async function generateSmartInsights({ userId, current }) {
  const insights = [];
  if (!userId) return insights;
  const pastRecord = await Calculator.find({
    userId,
    _id: { $ne: current.excluded },
  })
    .sort({ date: -1 })
    .limit(10);

  // Need at least 3 records for trends to be meaningful
  if (pastRecord.length < 3) return insights;
  // ---- Historical averages ----
  const avgRange =
    pastRecord.reduce((sum, r) => sum + (r.finalRange || 0), 0) /
    pastRecord.length;

  const avgEfficiencyScore =
    pastRecord.reduce(
      (sum, r) => sum + (EFFICIENCY_SCORE[r.efficiency] || 2),
      0,
    ) / pastRecord.length;

  const avgStressScore =
    pastRecord.reduce(
      (sum, r) => sum + (STRESS_SCORE[r.batteryStress] || 1),
      0,
    ) / pastRecord.length;

  const avgEnergyConsumption =
    pastRecord.reduce((sum, r) => sum + (r.energyConsumption || 0), 0) /
    pastRecord.length;

  // ---- Range trend ----
  const rangeDifferentPercent =
    avgRange > 0 ? ((current.finalRange - avgRange) / avgRange) * 100 : 0;

  if (rangeDifferentPercent <= -15) {
    insights.push(
      `Your range is ${Math.abs(rangeDifferentPercent).toFixed(0)}% lower than your recent average`,
    );
  } else if (rangeDifferentPercent >= 15) {
    insights.push(
      `Your range is ${rangeDifferentPercent.toFixed(0)}% better than your recent average.`,
    );
  }

  // ---- Efficiency trend ----
  const currentEFFscore = EFFICIENCY_SCORE[current.efficiency] || 2;
  if (currentEFFscore < avgEfficiencyScore - 0.5) {
    insights.push("Your efficiency has dropped compared to recent trips.");
  } else if (currentEFFscore > avgEfficiencyScore + 0.5) {
    insights.push("Your efficiency has improved compared to recent trips");
  }

  // ---- Battery stress trend ----
  const currentBaStress = STRESS_SCORE[current.batteryStress] || 0;
  if (currentBaStress > avgStressScore + 0.5) {
    insights.push("Battery stress increased compared to recent trips.");
  }

  // ---- Driving style pattern ----
  const aggressiveCount = pastRecord.filter(
    (r) => r.driving_style === "aggressive",
  ).length;
  if (
    current.drivingStyle === "aggressive" &&
    aggressiveCount > pastRecord.length * 0.5
  ) {
    insights.push(
      "Your driving style is consistently causing high consumption.",
    );
  }

  // ---- Temperature pattern ----
  const coldTripsCount = pastRecord.filter((r) => r.temperature < 10).length;
  if (current.temperature < 10 && coldTripsCount > pastRecord.length * 0.5) {
    insights.push(
      "Cold weather has been consistently reducing your efficiency.",
    );
  }

  // ---- Energy consumption trend ----
  if (
    avgEnergyConsumption > 0 &&
    current.energyConsumption > avgEnergyConsumption * 1.15
  ) {
    insights.push(
      "Your energy consumption is trending higher than usual — worth checking driving habits or conditions",
    );
  }

  return insights;
}

// Default prices for the calculator form (public, no login needed)
exports.getPrices = (req, res) => {
  res.status(200).json({ data: getPriceDefaults() });
};