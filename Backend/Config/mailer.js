const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  const user = process.env.GMAIL_USER;
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");
  if (!user || !pass) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
  }
  return transporter;
};

// Throws if email is not configured or sending fails
module.exports = async ({ to, subject, html, replyTo }) => {
  const t = getTransporter();
  if (!t) throw new Error("Email not configured (GMAIL_USER / GMAIL_APP_PASSWORD missing).");
  await t.sendMail({
    from: `NovxX <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
    replyTo,
  });
};