const isStr = (v) => typeof v === "string";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (res, message) => res.status(400).json({ message });

// Blocks NoSQL injection too: email/password must be plain strings, never objects.
exports.validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};
  if (![name, email, password].every(isStr)) {
    return fail(res, "Name, email and password are required");
  }
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2 || cleanName.length > 30) {
    return fail(res, "Name must be 2-30 characters");
  }

  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
    return fail(res, "Please enter a valid email address.");
  }

  if (password.length < 6 || password.length > 100) {
    return fail(res, "Password must be 6-100 characters");
  }

  req.body.name = cleanName;
  req.body.email = cleanEmail;
  next();
};
// For login
exports.validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};
  if (!isStr(email) || !isStr(password) || !email.trim() || !password) {
    return fail(res, "Email and password are required.");
  }
  req.body.email = email.trim().toLowerCase();
  next();
};

// For forgot-password
exports.validateEmail = (req, res, next) => {
  const { email } = req.body || {};
  if (!isStr(email) || !EMAIL_RE.test(email.trim())) {
    return fail(res, "Please enter a valid email address");
  }

  req.body.email = email.trim().toLowerCase();
  next();
};

// ── Calculator ──
const REQUIRED_NUMBERS = {
  batteryPercent: [0, 100],
  fullRange: [1, 1500],
};
const OPTIONAL_NUMBERS = {
  batterySize: [1, 300],
  temperature: [-60, 70],
  passengers: [0, 10],
  vehicleLoad: [0, 2000],
  electricityPrice: [1, 1000],
  petrolPrice: [1, 5000],
  petrolKmPerL: [1, 60],
  monthlyKm: [1, 50000],
};
const ENUMS = {
  DrivingCondition: ["city", "highway", "mixed"],
  drivingStyle: ["eco", "normal", "aggressive"],
  terrainType: ["flat", "hilly", "mountainous"],
  vehicleType: ["sedan", "suv", "compact_ev", "hatchback", "truck"],
};

const isEmpty = (v) => v === undefined || v === null || v === "";

exports.validateCalculator = (req, res, next) => {
  const body = req.body || {};

  for (const [key, [min, max]] of Object.entries(REQUIRED_NUMBERS)) {
    const n = Number(body[key]);
    if (isEmpty(body[key]) || Number.isNaN(n) || n < min || n > max) {
      return fail(res, `${key} must be a number between ${min} and ${max}`);
    }
  }

  for (const [key, [min, max]] of Object.entries(OPTIONAL_NUMBERS)) {
    if (isEmpty(body[key])) continue;
    const n = Number(body[key]);
    if (Number.isNaN(n) || n < min || n > max) {
      return fail(res, `${key} must be a number between ${min} and ${max}`);
    }
  }
  // Optional enums — empty is allowed (controller falls back to the user's profile)
  for (const [key, allowed] of Object.entries(ENUMS)) {
    if (isEmpty(body[key])) continue;
    if (!isStr(body[key]) || !allowed.includes(body[key])) {
      return fail(res, `${key} must be one of : ${allowed.join(", ")}.`);
    }
  }

  next();
};