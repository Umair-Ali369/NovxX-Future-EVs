require("dotenv").config();

// Fail fast if required settings are missing — before anything else loads
const validateEnv = require("./Config/validateEnv");
validateEnv();

const express = require("express");
const cors = require("cors");
const ConnectDB = require("./Config/db");
const applySecurity = require("./MIddlewares/security");

const userRoutes = require("./Routes/userRoutes");
const resetRoutes = require("./Routes/passwordResetRoutes");
const accountRoutes = require("./Routes/accountRoutes");


ConnectDB().catch(() => {});
const app = express();
app.use("/ev/api", async (req, res, next) => {
  try {
    await ConnectDB();
    next();
  } catch (err) {
    console.log("DB not ready:", err.message);
    res.status(503).json({ message: "Database unavailable. Please try again." });
  }
});

// ── CORS: only your own frontend can call this API from a browser ──
const allowedOrigins = [
  "http://localhost:5173",
  "https://novxx-future-evs.vercel.app",
  process.env.FRONTEND_URL && process.env.FRONTEND_URL.replace(/\/$/, ""),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // no origin = Postman / server-to-server / health checks
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      console.warn("CORS blocked origin:", origin);
      callback(null, false);
    },
  }),
);

app.use(express.json({ limit: "100kb" }));
applySecurity(app);

// Health check (Render, uptime monitors)
app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));

app.use("/ev/api", userRoutes);
app.use("/ev/api", resetRoutes);
app.use("/ev/api", accountRoutes);

// Clean JSON errors instead of HTML pages / stack traces
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request too large." });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON." });
  }
  console.error("Unhandled error:", err.message);
  res.status(500).json({ message: "Something went wrong." });
});


// // Some networks refuse the DNS lookup Atlas needs (querySrv ECONNREFUSED).
// // Set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to work around it.
// if (process.env.DNS_SERVERS) {
//   require("dns").setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
// }

const PORT = process.env.PORT || 9000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));