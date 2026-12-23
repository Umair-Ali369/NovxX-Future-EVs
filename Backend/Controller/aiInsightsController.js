// FILE: Backend/Controller/aiInsightsController.js
// REPLACE ENTIRE FILE

const Groq = require("groq-sdk");

// maxRetries 1: one quick retry on network hiccups, then give up
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 1 });

// Model is switchable from .env / Render without touching code
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

// Never let a user wait longer than this for the AI
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 15000;

const FRIENDLY_ERROR = "AI tips are unavailable right now. Please try again later.";

// ── Helpers ──────────────────────────────────────────

const LEVELS = ["Low", "Moderate", "High"];
const CONDITIONS = ["city", "highway", "mixed"];
const STYLES = ["eco", "normal", "aggressive"];
const TERRAINS = ["flat", "hilly", "mountainous"];
const VEHICLE_TYPES = ["sedan", "suv", "hatchback", "truck", "compact_ev"];

// Accept only a value from the allowed list (case-insensitive), else null
const pickEnum = (value, allowed) => {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return allowed.find((a) => a.toLowerCase() === v) || null;
};

// Accept only a real number inside [min, max], else null (rounded to 2 places)
const num = (value, min, max) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 100) / 100;
};

// Remove "thinking" text, markdown and list symbols from model output
const cleanText = (raw) => {
  if (typeof raw !== "string") return "";
  let t = raw;
  t = t.replace(/<think>[\s\S]*?<\/think>/gi, ""); // complete think blocks
  t = t.replace(/<think>[\s\S]*$/i, ""); // think block that never closed
  t = t.replace(/<\/?think>/gi, "");
  t = t.replace(/[*_`#>]+/g, ""); // markdown symbols
  return t.trim();
};

// Turn model output into 1-3 clean insight lines (or [] if unusable)
const parseInsights = (raw) => {
  const text = cleanText(raw);
  if (!text) return [];

  let lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:[-•–—]|\d+[.)])\s*/, "").trim())
    .filter((l) => l.length >= 15 && l.length <= 400);

  // Model wrote one paragraph: split it into sentences instead
  if (lines.length === 1) {
    const sentences = lines[0]
      .split(/(?<=[.!?])\s+/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 15);
    if (sentences.length > 1) lines = sentences;
  }

  return [...new Set(lines)].slice(0, 3);
};

// One short paragraph for the weekly summary (or "" if unusable)
const parseSummary = (raw) => {
  const text = cleanText(raw).replace(/\s*\n+\s*/g, " ").trim();
  if (text.length < 30) return "";
  return text.length > 700 ? text.slice(0, 700).replace(/\s+\S*$/, "") + "…" : text;
};

// Safe call to Groq: timeout + clear errors
const askGroq = async (body) => {
  if (!process.env.GROQ_API_KEY) {
    const err = new Error("GROQ_API_KEY is not set");
    err.status = 503;
    throw err;
  }
  // gpt-oss models "think" before answering: keep it short and do not return it
  const reasoningParams = MODEL.startsWith("openai/gpt-oss")
    ? { reasoning_effort: "low", include_reasoning: false }
    : {};

  const completion = await groq.chat.completions.create(
    { model: MODEL, ...reasoningParams, ...body },
    { timeout: AI_TIMEOUT_MS },
  );

  const choice = completion.choices?.[0];
  const content = choice?.message?.content || "";
  if (choice?.finish_reason !== "stop" || content.length < 30) {
    // Server log only (no key, no user data): helps spot model problems
    console.error(
      "AI odd reply → finish:", choice?.finish_reason,
      "| fields:", Object.keys(choice?.message || {}).join(","),
      "| length:", content.length,
      "| start:", JSON.stringify(content.slice(0, 200)),
    );
  }
  return content;
};

// Same generic reply for every failure (details only go to the server log)
const sendAiError = (res, error, label) => {
  console.error(
    `${label}:`,
    error?.name || "Error",
    error?.status || "",
    String(error?.message || "").slice(0, 200),
  );
  const status = error?.status === 429 ? 429 : 503;
  return res.status(status).json({
    message:
      status === 429
        ? "Rate limit reached. Try again in a moment."
        : FRIENDLY_ERROR,
  });
};

// ── Generate AI Insights (called after calculator) ──
exports.generateAiInsights = async (req, res) => {
  try {
    const body = req.body || {};

    if (!body.efficiency) {
      return res.status(400).json({ message: "efficiency is required." });
    }

    // Only known values / plain numbers reach the prompt (blocks prompt injection)
    const efficiency = pickEnum(body.efficiency, LEVELS);
    if (!efficiency) {
      return res.status(400).json({ message: "efficiency is invalid." });
    }
    const batteryStress = pickEnum(body.batteryStress, LEVELS);
    const drivingCondition = pickEnum(body.drivingCondition, CONDITIONS);
    const drivingStyle = pickEnum(body.drivingStyle, STYLES);
    const terrainType = pickEnum(body.terrainType, TERRAINS);
    const vehicleType = pickEnum(body.vehicleType, VEHICLE_TYPES);

    const batteryLevel = num(body.batteryLevel ?? body.batteryUsage, 0, 100);
    const range = num(body.range, 0, 2000);
    const energy = num(body.energyConsumption, 0, 500);
    const temperature = num(body.temperature, -60, 80);
    const passengers = num(body.passengers, 0, 20);
    const vehicleLoad = num(body.vehicleLoad, 0, 5000);
    const acUsage = body.acUsage === true || body.acUsage === "true";

    const evCost = num(body.evCostPer100km, 0, 1000000);
    const petrolCost = num(body.petrolCostPer100km, 0, 1000000);
    const savingPercent = num(body.savingPercent, -10000, 100);
    const hasCost = evCost !== null && petrolCost !== null;
    const hasWarnings = body.hasWarnings === true;

    const show = (v, unit = "") => (v === null ? "not given" : `${v}${unit}`);

    const prompt = `A user just ran the NovxX EV calculator. These numbers were calculated by the app (estimates, not measurements):

- Vehicle type: ${vehicleType ? vehicleType.replace("_", " ") : "not specified"}
- Current battery level: ${show(batteryLevel, "%")}
- Estimated range at this level: ${show(range, " km")}
- Energy consumption: ${show(energy, " kWh/100km")}
- Efficiency score: ${efficiency} (estimated range compared with rated range)
- Battery stress: ${batteryStress || "not given"}
- Driving condition: ${drivingCondition || "not specified"}
- Driving style: ${drivingStyle || "not specified"}
- Terrain: ${terrainType || "not specified"}
- Outside temperature: ${show(temperature, "°C")}
- AC on: ${acUsage ? "yes" : "no"}
- Passengers: ${passengers ?? 1}
- Extra cargo: ${vehicleLoad ?? 0} kg
${hasCost ? `- Running cost: Rs ${evCost} per 100 km on electricity vs Rs ${petrolCost} per 100 km on petrol${savingPercent !== null ? ` (electric is ${Math.abs(savingPercent)}% ${savingPercent >= 0 ? "cheaper" : "more expensive"})` : ""}` : ""}
${hasWarnings ? "- The app flagged some inputs as unusual (for example an unrealistic battery size)." : ""}

Give exactly 3 insights. Rules:
- 1-2 short sentences each, plain English, no numbering, bullets, dashes or markdown
- Separate insights with a single newline
- Base them only on the data above. Do not invent numbers, prices, percentages or facts that are not listed
- Mention the user's own values (style, terrain, temperature, load, AC) where they matter
- Say "estimated" or "about" when you quote a figure; never promise results
- Do not give medical, legal or safety guarantees
- Battery level means how full the battery is, not how much energy was used
- Be practical, like a friendly EV coach${hasWarnings ? "\n- Start with one insight telling the user to double-check their battery size or other unusual inputs" : ""}`;

    const responseText = await askGroq({
      messages: [
        {
          role: "system",
          content:
            "You are an EV performance coach for the NovxX platform. You give short, specific tips based only on the numbers you are given. Your tips are advice, not guarantees. Never invent data.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.6,
      // generous limit: some models spend tokens "thinking" before answering
      max_tokens: 1000,
    });

    const aiInsights = parseInsights(responseText);

    if (aiInsights.length === 0) {
      console.error("AI Insight Error: model returned no usable text");
      return res.status(503).json({ message: FRIENDLY_ERROR });
    }

    res.status(200).json({ aiInsights, model: MODEL });
  } catch (error) {
    return sendAiError(res, error, "AI Insight Error");
  }
};

// ── Generate Weekly Summary (called from Dashboard) ──
exports.generateWeeklySummary = async (req, res) => {
  try {
    let { calculations } = req.body || {};

    if (!Array.isArray(calculations) || calculations.length < 3) {
      return res.status(400).json({
        message: "At least 3 calculations needed for a weekly summary.",
      });
    }

    // Never trust the client with an unbounded list; keep only safe values
    calculations = calculations.slice(0, 20).map((c) => ({
      range: num(c?.finalRange, 0, 2000),
      energy: num(c?.energyConsumption, 0, 500),
      condition: pickEnum(c?.DrivingCondition ?? c?.drivingCondition, CONDITIONS),
      efficiency: pickEnum(c?.efficiency, LEVELS),
      stress: pickEnum(c?.batteryStress, LEVELS),
    }));

    const avg = (key) => {
      const vals = calculations.map((c) => c[key]).filter((v) => v !== null);
      return vals.length
        ? vals.reduce((sum, v) => sum + v, 0) / vals.length
        : null;
    };
    const avgRange = avg("range");
    const avgEnergy = avg("energy");

    const conditionCounts = calculations.reduce((acc, c) => {
      const key = c.condition || "unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const mostUsed = Object.entries(conditionCounts).sort(
      (a, b) => b[1] - a[1],
    )[0][0];

    const levelAverage = (key) => {
      const map = { Low: 1, Moderate: 2, High: 3 };
      const vals = calculations.map((c) => map[c[key]]).filter(Boolean);
      if (!vals.length) return null;
      const m = vals.reduce((x, y) => x + y, 0) / vals.length;
      return m >= 2.5 ? "High" : m >= 1.5 ? "Moderate" : "Low";
    };
    const efficiencyLabel = levelAverage("efficiency") || "Moderate";
    const stressLabel = levelAverage("stress") || "Low";

    const prompt = `Here is a summary of a user's last ${calculations.length} calculator runs on NovxX (estimates, not measurements):

- Average estimated range: ${avgRange === null ? "not given" : avgRange.toFixed(1) + " km"}
- Average energy consumption: ${avgEnergy === null ? "not given" : avgEnergy.toFixed(2) + " kWh/100km"}
- Overall efficiency: ${efficiencyLabel}
- Battery stress level: ${stressLabel}
- Most used driving condition: ${mostUsed}

Write a short weekly summary in 3 or 4 sentences:
1. One sentence on what is going well.
2. One sentence on the best area to improve. If the numbers already look good, say the goal is to keep the same habits.
3. One practical tip for next week that any driver can do (for example smoother acceleration, steady speed, pre-planning charging, tire pressure, lighter load, or limiting AC).

Rules:
- Use only the data above. Do not invent comparisons, trends or numbers that are not listed
- Do not mention EV lanes, specific roads, charging stations, apps, or anything about infrastructure
- Plain text only: no bullets, numbers, dashes or markdown
- Say "estimated" or "about" when you quote a figure; never promise results
- Warm, friendly tone`;

    const summaryText = await askGroq({
      messages: [
        {
          role: "system",
          content:
            "You are a friendly EV performance coach for the NovxX platform. You write short weekly summaries using only the numbers you are given. Your advice is not a guarantee. Never invent data.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const summary = parseSummary(summaryText);

    if (!summary) {
      console.error("Weekly Summary Error: model returned no usable text");
      return res.status(503).json({ message: FRIENDLY_ERROR });
    }

    res.status(200).json({
      summary,
      stats: {
        avgRange: avgRange === null ? null : avgRange.toFixed(1),
        avgEnergy: avgEnergy === null ? null : avgEnergy.toFixed(2),
        efficiency: efficiencyLabel,
        stress: stressLabel,
        mostUsed,
        tripCount: calculations.length,
      },
    });
  } catch (error) {
    return sendAiError(res, error, "Weekly Summary Error");
  }
};