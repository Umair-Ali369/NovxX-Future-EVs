const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../Models/User");
const { Resend } = require("resend");

// Created only if the key exists, so a missing key can't crash the whole server at startup
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const GENERIC_MESSAGE = "If that email exists, a reset link has been sent.";

// ── Forgot Password — send reset email ──
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email });
    if (!user) {
      // Same response whether the email exists or not
      return res.status(200).json({ message: GENERIC_MESSAGE });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = Date.now() + 1000 * 60 * 60; // 1 hour

    user.resetToken = resetToken;
    user.resetTokenExpiry = resetTokenExpiry;
    await user.save();

    if (!resend) {
      console.error("RESEND_API_KEY is not set — cannot send reset email.");
      return res.status(200).json({ message: GENERIC_MESSAGE });
    }

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;

    // Resend does NOT throw on API errors — it returns { data, error }
    const { error } = await resend.emails.send({
      from: "NovxX <onboarding@resend.dev>",
      to: email,
      subject: "Reset your NovxX password",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #091413; color: #E8EDEC; border-radius: 12px;">
          <h2 style="color: #44ACFF; margin-bottom: 8px;">Password Reset</h2>
          <p style="color: #9ca3af; margin-bottom: 24px;">
            You requested a password reset for your NovxX account. Click the button below to set a new password.
          </p>
          <a href="${resetLink}"
            style="display: inline-block; padding: 12px 28px; background: #44ACFF; color: #091413; font-weight: 700; border-radius: 8px; text-decoration: none; margin-bottom: 24px;">
            Reset Password
          </a>
          <p style="color: #4b5563; font-size: 13px;">
            This link expires in 1 hour. If you didn't request this, ignore this email.
          </p>
          <hr style="border-color: #1E332F; margin: 24px 0;" />
          <p style="color: #374151; font-size: 12px;">NovxX — Intelligent EV Platform</p>
        </div>
      `,
    });

    if (error) {
      // Check the SERVER TERMINAL for this line if no email arrives
      console.error("Resend failed:", error);
    }

    res.status(200).json({ message: GENERIC_MESSAGE });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    res.status(500).json({ message: "Failed to send reset email." });
  }
};

// ── Reset Password — verify token + set new password ──
exports.resetPassword = async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;

    if (!email || !token || !newPassword) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 100) {
      return res.status(400).json({ message: "Password must be 6-100 characters." });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      resetToken: String(token),
      resetTokenExpiry: { $gt: Date.now() }, // token not expired
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset link." });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordChangedAt = new Date(); // logs out every old session
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    res.status(200).json({ message: "Password reset successful. You can now log in." });
  } catch (error) {
    console.error("Reset password error:", error.message);
    res.status(500).json({ message: "Failed to reset password. Try again." });
  }
};