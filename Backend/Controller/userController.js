const bcrypt = require("bcryptjs");
const User = require("../Models/User");
const { signToken } = require("../Config/token");
const Calculator = require("../Models/Calculator");

// REGISTER USERS
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All Field are required" });
    }

    // check if user already exist
    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(403).json({ message: "User already Exist" });
    }

    // password hashing ( security )
    const hashPassword = await bcrypt.hash(password, 10);

    // new user
    const user = await User.create({
      name,
      email,
      password: hashPassword,
    });

    res.status(200).json({
      message: `User Registered!`,
      User: {
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.log("REGISTER ERROR:", err);
    res.status(500).json({ message: "Registration failed. Please try again." });
  }
};

// LOGIN USER
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const token = signToken(user._id);

    // sanitize user object
    const {
      password: _p,
      resetToken: _t,
      resetTokenExpiry: _e,
      passwordChangedAt: _c,
      ...safeUser
    } = user._doc;

    return res.status(200).json({
      message: "Logged!",
      User: safeUser,
      token,
    });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ message: "Server Error" });
  }
};

// DASHBOARD VIEW
// Reads only what the page needs: the 10 newest records plus totals and
// averages calculated inside MongoDB, so a user with thousands of
// calculations does not make the page slow.
const RECENT_LIMIT = 10;

exports.dashboard = async (req, res) => {
  try {
    // Only ever the logged-in user's own data (set by the protect middleware)
    if (!req.user?._id) {
      return res.status(401).json({ message: "Unauthorized — please log in" });
    }
    // Calculator.userId is stored as a plain string, and aggregate() does not
    // convert types for us, so use a string here.
    const filter = { userId: String(req.user._id) };

    const [totalCalculationCount, avgResult, conditionResult, lastFive] =
      await Promise.all([
        Calculator.countDocuments(filter),
        Calculator.aggregate([
          { $match: filter },
          { $group: { _id: null, avgRange: { $avg: "$finalRange" } } },
        ]),
        Calculator.aggregate([
          { $match: filter },
          {
            $group: {
              _id: { $ifNull: ["$DrivingCondition", "unknown"] },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 1 },
        ]),
        Calculator.find(filter).sort({ date: -1 }).limit(RECENT_LIMIT).lean(),
      ]);

    if (totalCalculationCount === 0) {
      return res.status(200).json({
        data: {
          avgRange: 0,
          mostUsed: "N/A",
          totalCalculationCount: 0,
          lastFive: [],
        },
      });
    }

    res.status(200).json({
      data: {
        lastFive,
        avgRange: avgResult[0]?.avgRange || 0,
        mostUsed: conditionResult[0]?._id || "N/A",
        totalCalculationCount,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);
    res.status(500).json({ message: "Server Error" });
  }
};