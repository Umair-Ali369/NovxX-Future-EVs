const bcrypt = require("bcryptjs");
const User = require("../Models/User");
const Calculator = require("../Models/Calculator");
const { signToken } = require("../Config/token");

// ── Change password (logged in) ──
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Current and new Password are required" });
    }
    if (newPassword.length < 6 || newPassword.length > 100) {
      return res
        .status(400)
        .json({ message: "New Password must be 6-100 characters" });
    }
    if (currentPassword == newPassword) {
      return res
        .status(400)
        .json({ message: "New Password must be different from current one" });
    }

    // protect() strips the password field, so load the full user here
    const user = await User.findById(req.user._id);
    if (!user) return res.status(401).json({ message: "Account not found" });

    const Ok = await bcrypt.compare(currentPassword, user.password);
    if (!Ok)
      return res.status(400).json({ message: "Current Password is incorrect" });

    user.password = await bcrypt.hash(newPassword, 10);
    // every older login token (other devices, stolen tokens) stops working
    user.passwordChangedAt = new Date();

    await user.save();

    // fresh token so THIS device stays logged in
    res.status(200).json({ message: "Password Updated.", token: signToken(user._id) });
  } catch (error) {
    console.error("Change Password Error: ", error.message);
    res.status(500).json({ message: "Failed to update password." });
  }
};

// ── Delete account (needs password confirmation) ──
exports.deleteAccount = async (req, res) => {
  try {
    const { password } = req.body || {};
    if (typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Password is requried to delete your account" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(401).json({ message: "Account not found" });

    const Ok = await bcrypt.compare(password, user.password);
    if (!Ok)
      return res.status(400).json({ message: "Password is incorrect" });

    await Calculator.deleteMany({ userId: user._id });
    await User.findByIdAndDelete(user._id);

    res.status(200).json({ message: "Account Deleted Successfully." });
  } catch (error) {
    console.error("Delete Account Error: ", error.message);
    res.status(500).json({ message: "Failed to delete account." });
  }
};