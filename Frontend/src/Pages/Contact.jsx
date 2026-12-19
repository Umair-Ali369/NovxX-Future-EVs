import React from "react";
import { useState } from "react";
import API from "../Api/api";
import { Link } from "react-router-dom"

const inputClass =
  "w-full px-4 py-3 rounded-lg bg-[#091413] border border-white/10 text-[#E8EDEC] placeholder-gray-600 focus:outline-none focus:border-[#44ACFF]/50 transition-colors text-sm";

const TYPES = [
  { value: "feedback", label: "Feedback" },
  { value: "bug", label: "Report a Bug" },
  { value: "question", label: "Question" },
  { value: "other", label: "Other" },
];

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    type: "feedback",
    message: "",
    website: "",
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.name.trim() < 2) return setError("Please enter your name");
    if (!form.email.trim()) return setError("Please enter your email");
    if (form.message.trim().length < 10)
      return setError("Message must be at least 10 characters");

    setLoading(true);
    try {
      await API.post("/contact", form);
      setSent(true);
    } catch (error) {
      setError(
        error.response?.data?.message || "Something went wrong. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-[#091413] px-4 md:px-6 py-20 md:pt-32">
      <div className="max-w-xl mx-auto flex flex-col gap-8">
        <div>
          <p className="text-[#44ACFF] font-semibold tracking-widest uppercase text-xs mb-1">
            Contact
          </p>
          <h1 className="text-2xl md:text-4xl font-bold text-[#E8EDEC]">
            Get in touch
          </h1>
          <p className="text-gray-500 text-sm mt-2 leading-relaxed">
            Found a bug, have an idea, or want to ask something? NovxX is built
            by one developer, and every message gets read.
          </p>
        </div>

        <div className="bg-[#0F1F1D] border border-white/10 rounded-2xl p-6 md:p-8">
          {sent ? (
            <div className="flex flex-col items-center gap-4 text-center py-6">
              <div className="w-14 h-14 rounded-full bg-[#22c55e]/10 border border-[#22c55e]/20 flex items-center justify-center text-2xl">
                ✅
              </div>
              <h2 className="font-bold text-xl text-[#E8EDEC]">Message sent</h2>
              <p className="text-gray-400 text-sm">
                Thanks for reaching out. I'll reply to the email you provided.
              </p>
              <Link to="/" className="text-sm text-[#44ACFF] hover:underline">
                ← Back to Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={set("name")}
                  maxLength={80}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  Topic
                </label>
                <select
                  value={form.type}
                  onChange={set("type")}
                  className={inputClass}
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  Message
                </label>
                <textarea
                  value={form.message}
                  onChange={set("message")}
                  rows={5}
                  maxLength={2000}
                  className={inputClass}
                />
                <p className="text-xs text-gray-600 self-end">
                  {form.message.length}/2000
                </p>
              </div>

              {/* Honeypot — hidden from humans, bots fill it */}
              <input
                type="text"
                name="website"
                value={form.website}
                onChange={set("website")}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: "absolute", left: "-9999px", opacity: 0 }}
              />

              {error && (
                <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-[#44ACFF] text-[#091413] font-semibold hover:bg-[#5FB8FF] transition-colors disabled:opacity-50 btn-press"
              >
                {loading ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
