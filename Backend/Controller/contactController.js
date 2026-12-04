const Feedback = require("../Models/FeedBack");
const { Resend } = require("resend");

const TYPES = ["feedback", "bug", "question", "other"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

exports.submitContact = async (req, res) => {
  try {
    const { name, email, type, message, website } = req.body || {};
    // Honeypot: real users never fill the hidden "website" field. Bots do.
    if (website)
      return res.status(200).json({ message: "Thanks! Your message was send" });

    if (
      typeof email !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Name, email, and message is required." });
    }

    const cleanName = name.trim().replace(/[\r\n]+/g, " ");
    const cleanEmail = email.trim().toLowerCase();
    const cleanMessage = message.trim();
    const cleanType = TYPES.includes(type) ? type : "feedback";

    if (cleanName.length < 2 || cleanName.length > 60) {
      return res.status(400).json({ message: "Name must be 2-60 characters" });
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
      return res
        .status(400)
        .json({ message: "Please enter a valid email address" });
    }
    if (message.length < 10 || message.length > 2000) {
      return res
        .status(400)
        .json({ message: "Message must be 10-2000 characters" });
    }

    await Feedback.create({
      name: cleanName,
      email: cleanEmail,
      type: cleanType,
      message: cleanType,
    });

    // Optional: email yourself a copy. Saved in the DB either way.
    if (process.env.RESEND_API_KEY && process.env.CONTACT_RECEIVER_EMAIL) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from: "NovxX <onboardig@resend.dev>",
          to: process.env.CONTACT_RECEIVER_EMAIL,
          replyTo: cleanEmail,
          subject: `[NovxX ${cleanType}] from ${cleanName}`,
          html: `<p><b>${esc(cleanName)}</b> (${esc(cleanEmail)}) — ${esc(cleanType)}</p><p>${esc(cleanMessage).replace(/\n/g, "<br/>")}</p>`,
        });
      } catch (mailError) {
        console.error(
          "Contact email failed (message still saved):",
          mailError.message,
        );
      }
    }

    res.status(200).json({ message: "Thanks! Your message was send" });
  } catch (error) {
    console.error("Contact error:", error.message);
    res
      .status(500)
      .json({ message: "Failed to send message. Please try again." });
  }
};
