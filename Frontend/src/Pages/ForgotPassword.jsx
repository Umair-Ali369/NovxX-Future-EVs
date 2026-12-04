import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../Api/api";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return setError("Please enter you email.");
    setLoading(true);
    setError("");
    try {
      await API.post("/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Something went wrong. Try again",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#091413] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="text-2xl font-bold text-[#E8EDEC]">
            Novx<span className="text-[#44ACFF]">X</span>
          </Link>
        </div>

        <div className="bg-[#0F1F1D] border border-white/10 rounded-2xl p-8 flex flex-col gap-6">
          {sent ? (
            /* ── Success state ── */
            <div className="flex flex-col items-center gap-4 text-center py-4">
              <div className="w-14 h-14 rounded-full bg-[#44ACFF]/10 border border-[#44ACFF]/20 flex items-center justify-center text-2xl">
                📬
              </div>
              <h2 className="font-bold text-xl text-[#E8EDEC]">
                Check your email
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                If <span className="text-[#E8EDEC]">{email}</span> is
                registered, we've sent a password reset link. Check your inbox
                and spam folder.
              </p>
              <Link
                to="/login"
                className="mt-2 text-sm text-[#44ACFF] hover:underline"
              >
                ← Back to Login
              </Link>
            </div>
          ) : (
            /* ── Form state ── */
            <>
              <div>
                <h2 className="font-bold text-2xl text-[#E8EDEC] mb-1">
                  Forgot password?
                </h2>
                <p className="text-gray-400 text-sm">
                  Enter your email and we'll send you a reset link.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm text-gray-400 font-medium">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-lg bg-[#091413] border border-white/10 text-[#E8EDEC] placeholder-gray-600 focus:outline-none focus:border-[#44ACFF]/50 transition-colors text-sm"
                  />
                </div>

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
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>

              <p className="text-center text-sm text-gray-500">
                Remember it?{" "}
                <Link
                  to="/login"
                  className="text-[#44ACFF] hover:underline font-medium"
                >
                  Back to Login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
