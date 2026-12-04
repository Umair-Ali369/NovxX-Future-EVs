const REQUIRED = ["MONGO_URL", "JWT_SECRET", "GROQ_API_KEY"];
const RECOMMENDED = ["FRONTEND_URL", "RESEND_API_KEY"];

module.exports = () => {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Missing required env vars: ${missing.join(", ")}`);
    process.exit(1);
  }

  const warn = RECOMMENDED.filter((key) => !process.env[key]);
  if (warn.length > 0) {
    console.warn(
      `Missing Optional env vars (some features won't work) : ${warn.join(", ")}`,
    );
  }
};
