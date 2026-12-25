const jwt = require("jsonwebtoken")
const User = require("../Models/User");

// Errors that mean "this token is no good" (the user must log in again)
const TOKEN_ERRORS = [
  "JsonWebTokenError",
  "TokenExpiredError",
  "NotBeforeError",
  "CastError", // token holds a malformed user id
];

const protect = async (req, res, next) => {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token." });
  }

  const token = header.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const user = await User.findById(decoded.id).select("-password");

    // Token is valid but the account was deleted
    if (!user) {
      return res
        .status(401)
        .json({ message: "Not authorized, account no longer exists." });
    }

    // Password was changed after this token was issued -> token is stale
    if (user.passwordChangedAt) {
      const changedAtSec = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (decoded.iat < changedAtSec) {
        return res
          .status(401)
          .json({ message: "Password was changed, please log in again." });
      }
    }

    req.user = user;
    return next();
  } catch (err) {
    if (TOKEN_ERRORS.includes(err.name)) {
      return res.status(401).json({ message: "Not authorized, please log in again." });
    }
    // Database trouble etc.: NOT a login problem, so do not log the user out
    console.error("Auth middleware error:", err.name, err.message);
    return res.status(500).json({ message: "Something went wrong." });
  }
};

module.exports = protect;