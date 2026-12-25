// FILE: Backend/Config/token.js
// NEW FILE

const jwt = require("jsonwebtoken");

// How long a login lasts. Change on Render with JWT_EXPIRES_IN (e.g. 30d)
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: EXPIRES_IN,
  });

module.exports = { signToken };