const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const makeLimiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
  });

// GENERAL API LIMIT
const generalLimiter = makeLimiter(
  15,
  300,
  "Too many requests. Please slow down",
);

// LOGIN / REGISTER / PASSWORD RESET - BRUTE-FORCE PROTECTION
const authLimiter = makeLimiter(
  15,
  10,
  "Too many attempts. Try again in 15 minutes",
);

// AI ENDPOINTS - PROTECT YOU GROK QUOTA
const aiLimiter = makeLimiter(
  60,
  30,
  "AI request limit reached. Try again in an hour",
);

// CONTACT LIMITER
const contactLimiter = makeLimiter(60, 5, "Too many messages. Try again later.");

const applySecurity = (app) => {
  app.set("trust proxy", 1); // required on render so rate limit sees real client IP
  app.use(helmet());
  app.use("/ev/api", generalLimiter);
  app.use("/ev/api/user/register", authLimiter);
  app.use("/ev/api/user/login", authLimiter);
  app.use("/ev/api/forgot-password", authLimiter);
  app.use("/ev/api/reset-password", authLimiter);
  app.use("/ev/api/ai", aiLimiter);
  app.use("/ev/api/contact", contactLimiter);
  app.use("/ev/api/user/change-password", authLimiter);
  app.use("/ev/api/user/delete-account", authLimiter);
};

module.exports = applySecurity;
