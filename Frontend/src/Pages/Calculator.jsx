import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCalculator } from "../context/CalculatorContext";
import useScrollReveal from "../hooks/useScrollReveal";
import ShareCard from "../components/ShareCard";
import AiInsightsPanel from "../components/AiInsightsPannel";
import API from "../Api/api";

// Keywords
// Only insights built from the user's own history belong in "Smart Insights".
// (Words like "increase" also appear in plain tips, so they are not used.)
const TREND_KEYWORDS = [
  "compared to",
  "recent average",
  "recent trips",
  "consistently",
  "trending",
];

const isTrendInsight = (insight) =>
  TREND_KEYWORDS.some((kw) => insight.toLowerCase().includes(kw));

// Reusable input label
const Label = ({ children, required }) => (
  <label className="text-sm font-semibold text-gray-300">
    {required && <span className="text-[#44ACFF] mr-1"> * </span>}
    {children}
  </label>
);

// Reusable input field
const Input = ({ ...props }) => (
  <input
    {...props}
    className="w-full p-3 rounded-lg bg-[#091413] border border-white/10 text-[#E8EDEC] placeholder-gray-600 focus:outline-none focus:border-[#44ACFF]/50 transition-colors"
  />
);

// Reusable select field
const Select = ({ children, ...props }) => (
  <select
    {...props}
    className="w-full p-3 rounded-lg bg-[#091413] border border-white/10 text-[#E8EDEC] focus:outline-none focus:border-[#44ACFF]/50 transition-colors"
  >
    {children}
  </select>
);

// Result stat card
const StatsCard = ({ label, value }) => (
  <div className="bg-[#091413] border border-white/10 rounded-lg p-4 flex flex-col gap-1">
    <p className="text-xs text-gray-500 uppercase tracking-wider"> {label} </p>
    <p className="text-lg font-bold text-[#E8EDEC]"> {value} </p>
  </div>
);

// Money formatting (Pakistani rupees)
const rs = (n) =>
  n == null || Number.isNaN(Number(n))
    ? "N/A"
    : `Rs ${Number(n).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

const cap = (t) => (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : "N/A");

// Price input with default hint
const PriceField = ({ label, unit, value, onChange, defaultValue }) => (
  <div className="flex flex-col gap-2">
    <Label>
      {label} <span className="text-gray-600 font-normal">({unit})</span>
    </Label>
    <Input
      type="number"
      min="0"
      step="any"
      placeholder={defaultValue != null ? `Default: ${defaultValue}` : ""}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const Calculator = () => {
  const [batteryPercent, setBatteryPercent] = useState("");
  const [fullRange, setFullRange] = useState("");
  const [DrivingCondition, setDrivingCondition] = useState("");
  const [acUsage, setAcUsage] = useState(false);
  const [passengers, setPassengers] = useState(1);
  const [batterySize, setBatterySize] = useState("");
  const [temperature, setTemperature] = useState("");
  const [drivingStyle, setDrivingStyle] = useState("");
  const [vehicleLoad, setVehicleLoad] = useState("");
  const [terrainType, setTerrainType] = useState("");

  // Optional cost inputs (empty = server default is used)
  const [electricityPrice, setElectricityPrice] = useState("");
  const [petrolPrice, setPetrolPrice] = useState("");
  const [petrolKmPerL, setPetrolKmPerL] = useState("");
  const [monthlyKm, setMonthlyKm] = useState("");
  const [priceDefaults, setPriceDefaults] = useState(null);

  const [share, setShare] = useState(false);

  const ref = useScrollReveal();
  const ref1 = useScrollReveal();

  // Load default prices (if this fails the form still works, server uses defaults)
  useEffect(() => {
    let cancelled = false;
    API.get("/prices")
      .then((res) => {
        if (!cancelled) setPriceDefaults(res.data?.data || null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const [error, setError] = useState("");

  const { calculate, loading, EVresult, setEVResult, calcError } =
    useCalculator();

  const handleCalculator = () => {
    if (
      !batteryPercent ||
      !fullRange ||
      !DrivingCondition ||
      !batterySize ||
      !temperature ||
      !drivingStyle ||
      !terrainType
    ) {
      return setError("Please fill the all required fields to calculate.");
    }
    if (Number(batteryPercent) < 0 || Number(batteryPercent) > 100) {
      return setError("Battery level must be between 0 and 100.");
    }
    if (passengers !== "" && Number(passengers) < 0) {
      return setError("Passengers cannot be negative.");
    }
    if (vehicleLoad !== "" && Number(vehicleLoad) < 0) {
      return setError("Vehicle load cannot be negative.");
    }
    const priceInputs = { electricityPrice, petrolPrice, petrolKmPerL, monthlyKm };
    for (const val of Object.values(priceInputs)) {
      if (val !== "" && !(Number(val) > 0)) {
        return setError("Cost fields must be greater than 0 (or leave them empty).");
      }
    }
    setError("");

    // send price fields only when the user typed something
    const prices = {};
    for (const [key, val] of Object.entries(priceInputs)) {
      if (val !== "") prices[key] = val;
    }

    calculate({
      ...prices,
      batteryPercent,
      fullRange,
      DrivingCondition,
      acUsage,
      passengers,
      batterySize,
      terrainType,
      temperature,
      drivingStyle,
      vehicleLoad,
    });
  };

  const reset = () => {
    setBatteryPercent("");
    setFullRange("");
    setDrivingCondition("");
    setAcUsage(false);
    setPassengers(1);
    setBatterySize("");
    setVehicleLoad("");
    setDrivingStyle("");
    setTerrainType("");
    setTemperature("");
    setElectricityPrice("");
    setPetrolPrice("");
    setPetrolKmPerL("");
    setMonthlyKm("");
    setEVResult(null);
    setError("");
  };

  const result = EVresult?.data;
  const cost = result?.cost;
  const assumptions = result?.assumptions;
  const warnings = result?.warnings || [];
  const evCheaper = cost ? cost.savingPer100km >= 0 : true;

  const allInsights = EVresult?.data?.insights || [];
  const basicInsights = allInsights.filter((msg) => !isTrendInsight(msg));
  const smartInsights = allInsights.filter((msg) => isTrendInsight(msg));

  return (
    <>
      <section
        ref={ref}
        className="bg-[#091413] min-h-screen px-4 md:px-6 py-16 md:py-24 pt-24 md:pt-32"
      >
        <div className="max-w-6xl mx-auto">
          {/* Page Header */}
          <div className="flex flex-col items-center text-center mb-8 md:mb-12">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#44ACFF]/30 bg-[#44ACFF]/5 text-[#44ACFF] text-xs font-semibold tracking-widest uppercase mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#44ACFF] animate-pulse" />
              Battery & Efficiency Analyzer
            </span>
            <h1 className="font-bold text-2xl md:text-5xl text-[#E8EDEC] leading-tight mb-3 md:mb-4">
              Analyze Your EV performance
            </h1>
            <p className="text-gray-400 max-w-2xl leading-relaxed">
              Get a detailed breakdown of your estimated range, efficiency
              score, battery stress level, and energy consumption based on real
              driving conditions.
            </p>
          </div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {/* LEFT input form */}
            <div
              ref={ref1}
              className=" bg-[#0F1F1D] border border-white/10 rounded-2xl p-5 md:p-8 flex flex-col gap-6 md:gap-8"
            >
              {/* Group 1 Battery */}
              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">
                  Battery
                </h3>

                <div className="flex flex-col gap-2">
                  <Label required> Current Battery Level (%) </Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="e.g. 80"
                    value={batteryPercent}
                    onChange={(e) => setBatteryPercent(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label required> Battery Size (kWh) </Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 60"
                    value={batterySize}
                    onChange={(e) => setBatterySize(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label required> Vehicle Full Range (km) </Label>
                  <Input
                    type="number"
                    step="1"
                    min="0"
                    placeholder="e.g. 400"
                    value={fullRange}
                    onChange={(e) => setFullRange(e.target.value)}
                  />
                </div>
              </div>

              {/* Group 2 Conditions */}
              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">
                  Driving Conditions
                </h3>

                <div className="flex flex-col gap-2">
                  <Label required> Driving Condition </Label>
                  <Select
                    value={DrivingCondition}
                    onChange={(e) => setDrivingCondition(e.target.value)}
                  >
                    <option value=""> Select </option>
                    <option value="city"> City </option>
                    <option value="highway"> Highway </option>
                    <option value="mixed"> Mixed </option>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label required> Driving Style </Label>
                  <Select
                    value={drivingStyle}
                    onChange={(e) => setDrivingStyle(e.target.value)}
                  >
                    <option value=""> Select </option>
                    <option value="eco"> Eco </option>
                    <option value="normal"> Normal </option>
                    <option value="aggressive"> Aggressive </option>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label required> Terrain Type </Label>
                  <Select
                    value={terrainType}
                    onChange={(e) => setTerrainType(e.target.value)}
                  >
                    <option value=""> Select </option>
                    <option value="flat"> Flat </option>
                    <option value="hilly"> Hilly </option>
                    <option value="mountainous"> Mountainous </option>
                  </Select>
                </div>
              </div>

              {/* Group 3 Environment */}
              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">
                  Enviornment
                </h3>

                <div className="flex flex-col gap-2">
                  <Label required> Outside Temperature (°C) </Label>
                  <Input
                    type="number"
                    placeholder="e.g. 25"
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between py-1">
                  <Label> AC Usage </Label>
                  <button
                    onClick={() => setAcUsage(!acUsage)}
                    className={`w-12 h-6 rounded-full border transition-colors relative ${
                      acUsage
                        ? "bg-[#44ACFF] border-[#44ACFF]"
                        : "bg-transparent border-white/20"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${
                        acUsage ? "left-6" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Group 4 Load */}
              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">
                  Load
                </h3>

                <div className="flex flex-col gap-2">
                  <Label> Passengers </Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 2"
                    value={passengers}
                    onChange={(e) => setPassengers(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label> Vehicle Load (kg) </Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="Extra cargo weight"
                    value={vehicleLoad}
                    onChange={(e) => setVehicleLoad(e.target.value)}
                  />
                </div>
              </div>

              {/* Group 5 Cost comparison (optional) */}
              <details className="group">
                <summary className="cursor-pointer text-xs font-semibold text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2 select-none">
                  Cost comparison (optional)
                </summary>
                <div className="flex flex-col gap-4 mt-4">
                  <p className="text-xs text-gray-500">
                    Leave empty to use default prices
                    {priceDefaults?.updated
                      ? ` (as of ${priceDefaults.updated})`
                      : ""}
                    . Prices change, so enter your own for a closer estimate.
                  </p>
                  <PriceField
                    label="Electricity price"
                    unit="Rs per kWh"
                    value={electricityPrice}
                    onChange={setElectricityPrice}
                    defaultValue={priceDefaults?.electricityPrice}
                  />
                  <PriceField
                    label="Petrol price"
                    unit="Rs per litre"
                    value={petrolPrice}
                    onChange={setPetrolPrice}
                    defaultValue={priceDefaults?.petrolPrice}
                  />
                  <PriceField
                    label="Your petrol car mileage"
                    unit="km per litre"
                    value={petrolKmPerL}
                    onChange={setPetrolKmPerL}
                    defaultValue={priceDefaults?.petrolKmPerL}
                  />
                  <PriceField
                    label="Distance you drive"
                    unit="km per month"
                    value={monthlyKm}
                    onChange={setMonthlyKm}
                    defaultValue={priceDefaults?.monthlyKm}
                  />
                </div>
              </details>

              {/* Errors */}
              {error && <p className="text-red-400 text-sm">{error}</p>}

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  onClick={handleCalculator}
                  disabled={loading}
                  className="flex-1 py-3.5 rounded-lg bg-[#44ACFF] text-[#091413] font-semibold hover:bg-[#5FB8FF] disabled:opacity-60 transition-colors"
                >
                  {loading ? "Analyzing" : "Analyze"}
                </button>
                <button
                  onClick={reset}
                  className="flex-1 py-3.5 rounded-lg border border-white/15 text-gray-300 font-semibold hover:border-white/30 transition-colors"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* RIGHT Result Panel */}
            <div className="bg-[#0F1F1D] border border-white/10 rounded-2xl p-5 md:p-8 flex flex-col gap-5 md:gap-6">
              {/* API/network error state */}
              {calcError && !EVresult && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-20">
                  <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-2xl">
                    ⚠️
                  </div>
                  <h3 className="font-bold text-lg text-[#E8EDEC]">
                    Calculation Failed
                  </h3>
                  <p className="text-red-400 text-sm max-w-xs">{calcError}</p>
                  <button
                    onClick={reset}
                    className="px-6 py-2 rounded-lg border border-white/15 text-gray-300 text-sm hover:border-white/30 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Empty state */}
              {!EVresult && !calcError && (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-20">
                  <div className="w-16 h-16 rounded-full bg-[#44ACFF]/10 border border-[#44ACFF]/20 flex items-center justify-center text-2xl">
                    ⚡
                  </div>
                  <h3 className="font-bold text-lg text-[#E8EDEC]">
                    Run your first analysis
                  </h3>
                  <p className="text-gray-500 text-sm max-w-xs">
                    Fill in the fields on the left and click Analyze to see your
                    battery and efficiency results here.
                  </p>
                </div>
              )}

              {/* Results */}
              {EVresult && (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-xl text-[#E8EDEC]">
                      Analysis Results
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShare(true)}
                        className="text-xs px-3 py-1.5 rounded-full border border-[#44ACFF]/30 text-[#44ACFF] hover:bg-[#44ACFF]/10 transition-colors"
                      >
                        Share ↗
                      </button>
                      <span className="text-xs text-green-400 bg-green-400/10 border border-green-400/20 px-2.5 py-1 rounded-full">
                        ✓ Complete
                      </span>
                    </div>
                  </div>

                  {/* Stat cards — Fixed: now in 2-col grid */}
                  <div className="grid grid-cols-2 gap-2 md:gap-3">
                    <StatsCard
                      label="Estimated Range"
                      value={`${EVresult.data.range} km`}
                    />
                    <StatsCard
                      label="Efficiency Score"
                      value={EVresult.data.efficiency}
                    />
                    <StatsCard
                      label="Battery Level"
                      value={`${EVresult.data.batteryUsage}%`}
                    />
                    <StatsCard
                      label="Battery Stress"
                      // Fixed: was battery_Stress → batteryStress
                      value={EVresult.data.batteryStress ?? "N/A"}
                    />
                    <StatsCard
                      label="Energy Consumption"
                      // Fixed: was energy_Consumption → energyConsumption
                      value={
                        EVresult.data.energyConsumption
                          ? `${EVresult.data.energyConsumption} kWh/100km`
                          : "N/A"
                      }
                    />
                    <StatsCard
                      label="Driving Condition"
                      value={
                        EVresult.data.drivingCondition
                          ? EVresult.data.drivingCondition
                              .charAt(0)
                              .toUpperCase() +
                            EVresult.data.drivingCondition.slice(1)
                          : "N/A"
                      }
                    />
                  </div>

                  {/* Warnings from the server (e.g. unrealistic battery size) */}
                  {warnings.length > 0 && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col gap-2">
                      <h3 className="font-semibold text-sm text-amber-300">
                        ⚠️ Please double-check your inputs
                      </h3>
                      <ul className="flex flex-col gap-1">
                        {warnings.map((w, i) => (
                          <li key={i} className="text-sm text-amber-100/90">
                            {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Cost comparison */}
                  {cost && (
                    <div className="flex flex-col gap-3">
                      <h3 className="font-semibold text-sm text-gray-400 uppercase tracking-wider">
                        Cost vs Petrol
                      </h3>
                      <div className="grid grid-cols-2 gap-2 md:gap-3">
                        <StatsCard
                          label="EV cost / 100 km"
                          value={rs(cost.evCostPer100km)}
                        />
                        <StatsCard
                          label="Petrol cost / 100 km"
                          value={rs(cost.petrolCostPer100km)}
                        />
                        <StatsCard
                          label="EV cost / km"
                          value={`Rs ${Number(cost.evCostPerKm).toFixed(2)}`}
                        />
                        <StatsCard
                          label="Full battery charge"
                          value={rs(cost.fullChargeCost)}
                        />
                      </div>
                      <div
                        className={`rounded-xl p-4 border ${
                          evCheaper
                            ? "bg-green-500/10 border-green-500/30"
                            : "bg-red-500/10 border-red-500/30"
                        }`}
                      >
                        <p className="text-xs text-gray-400 uppercase tracking-wider">
                          {evCheaper ? "You save" : "EV costs more"}
                        </p>
                        <p
                          className={`text-xl font-bold ${
                            evCheaper ? "text-green-300" : "text-red-300"
                          }`}
                        >
                          {rs(Math.abs(cost.monthlySaving))} / month
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {rs(Math.abs(cost.savingPer100km))} per 100 km (
                          {Math.abs(cost.savingPercent)}%{" "}
                          {evCheaper ? "cheaper" : "more expensive"}) at{" "}
                          {cost.monthlyKm} km/month
                        </p>
                      </div>
                      <p className="text-xs text-gray-500">
                        Prices used: electricity Rs {cost.electricityPrice}/kWh,
                        petrol Rs {cost.petrolPrice}/L at {cost.petrolKmPerL}{" "}
                        km/L. Defaults updated {cost.pricesUpdated}.
                      </p>
                    </div>
                  )}

                  {/* Assumptions */}
                  {assumptions && (
                    <details className="bg-[#091413] border border-white/10 rounded-xl p-4">
                      <summary className="cursor-pointer text-sm font-semibold text-gray-300 select-none">
                        How this was calculated
                      </summary>
                      <div className="mt-3 flex flex-col gap-2 text-sm text-gray-400">
                        <p>
                          Rated range: {assumptions.ratedRange} km. Final range =
                          rated range × battery % × combined factor{" "}
                          <span className="text-[#E8EDEC]">
                            {assumptions.rangeFactor}
                          </span>
                          {assumptions.capApplied &&
                            ` (limited to ${assumptions.maxVsRated}× rated range)`}
                          .
                        </p>
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                          <li>Driving: ×{assumptions.factors.drivingCondition}</li>
                          <li>Style: ×{assumptions.factors.drivingStyle}</li>
                          <li>Terrain: ×{assumptions.factors.terrain}</li>
                          <li>
                            Vehicle (
                            {assumptions.vehicleType
                              ? cap(assumptions.vehicleType.replace("_", " "))
                              : "not set"}
                            ): ×
                            {assumptions.factors.vehicleType}
                          </li>
                          <li>Temperature: ×{assumptions.factors.temperature}</li>
                          <li>AC: ×{assumptions.factors.ac}</li>
                          <li>
                            Extra weight ({assumptions.extraWeightKg} kg): ×
                            {assumptions.factors.extraWeight}
                          </li>
                          <li>
                            Charging efficiency: {assumptions.chargingEfficiency * 100}%
                          </li>
                        </ul>
                        {assumptions.vehicleType && (
                          <p className="text-xs text-gray-500">
                            Vehicle type comes from your profile. Change it in
                            Account settings.
                          </p>
                        )}
                      </div>
                    </details>
                  )}

                  <p className="text-xs text-gray-500">
                    These are estimates, not guarantees. Real results depend on
                    your vehicle, road, weather and driving.
                  </p>

                  {/* Level 1 — Basic Insights */}
                  {basicInsights.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="font-semibold text-sm text-gray-400 uppercase tracking-wider">
                        Insights
                      </h3>
                      <ul className="flex flex-col gap-2">
                        {basicInsights.map((msg, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm text-gray-300"
                          >
                            <span className="text-[#44ACFF] mt-0.5">✦</span>
                            {msg}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Level 2 — Smart Insights */}
                  {smartInsights.length > 0 && (
                    <div className="bg-[#091413] border border-purple-500/20 rounded-xl p-4 flex flex-col gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🧠</span>
                        <h3 className="font-semibold text-sm text-purple-300">
                          Smart Insights
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500">
                        Based on your recent calculation history
                      </p>
                      <ul className="flex flex-col gap-2">
                        {smartInsights.map((msg, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm text-purple-100"
                          >
                            <span className="text-purple-400 mt-0.5">✦</span>
                            {msg}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {EVresult && (
                    <AiInsightsPanel
                      calculationData={{
                        range: result.range,
                        efficiency: result.efficiency,
                        batteryLevel: result.batteryUsage,
                        batteryStress: result.batteryStress,
                        energyConsumption: result.energyConsumption,
                        drivingCondition: result.drivingCondition,
                        drivingStyle: result.drivingStyle,
                        terrainType: result.TerrainType,
                        vehicleType: assumptions?.vehicleType,
                        temperature,
                        acUsage,
                        passengers,
                        vehicleLoad,
                        evCostPer100km: cost?.evCostPer100km,
                        petrolCostPer100km: cost?.petrolCostPer100km,
                        savingPercent: cost?.savingPercent,
                        hasWarnings: warnings.length > 0,
                      }}
                    />
                  )}

                  {/* CTA */}
                  <Link
                    to="/dashboard"
                    className="w-full py-3 rounded-lg border border-white/15 text-[#E8EDEC] text-sm font-semibold text-center hover:border-[#44ACFF]/50 hover:bg-white/5 transition-colors"
                  >
                    View Full Dashboard →
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {share && (
        <ShareCard
          result={EVresult?.data}
          onClose={() => setShare(false)}
        />
      )}
    </>
  );
};

export default Calculator;