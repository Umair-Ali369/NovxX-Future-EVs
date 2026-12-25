import React from "react";
import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import toast from "react-hot-toast";
import API from "../Api/api";
import { Link } from "react-router-dom";

const inputClass =
  "w-full px-4 py-3 rounded-lg bg-[#091413] border border-white/10 text-[#E8EDEC] placeholder-gray-600 focus:outline-none focus:border-[#44ACFF]/50 transition-colors text-sm";

const AccountSetting = () => {
  const { user, logOut } = useAuth();

  // Change Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");

  // Delete Account
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [delError, setDelError] = useState("");

  // handle change password function
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    if (!currentPassword || !newPassword || !confirmPassword)
      return setPwError("Please fill all fields.");
    if (newPassword.length < 6)
      return setPwError("New Password must be at least 6 characters");
    if (newPassword !== confirmPassword)
      return setPwError("New Passwords don't match.");

    setPwLoading(true);
    try {
      const { data } = await API.put("/user/change-password", {
        currentPassword,
        newPassword,
      });
      // server gives a fresh token; old ones (other devices) no longer work
      if (data?.token) localStorage.setItem("token", data.token);
      toast.success("Password Updated!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPwError(error.response?.data?.message || "Failed to update password.");
    } finally {
      setPwLoading(false);
    }
  };

  // handle delete account function
  const handleDelete = async (e) => {
    e.preventDefault();
    setDelError("");
    if (confirmText !== "DELETE" || confirmText === confirmText.toLowerCase())
      return setDelError(`Type "DELETE" in capital letters to confirm.`);
    if (!deletePassword) return setDelError("Enter your password");

    setDeleteLoading(true);
    try {
      await API.post("/user/delete-account", { password: deletePassword });
      toast.success("Account Deleted!");
      logOut(); // clears storage and redirects to /login
    } catch (error) {
      setDelError(error.response?.data?.message || "Failed to delete account.");
      setDeleteLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#091413] px-4 md:px-6 py-20 md:pt-32">
      <div className="max-w-2xl mx-auto flex flex-col gap-8">
        <div>
          <p className="text-[#44ACFF] font-semibold tracking-widest uppercase text-xs mb-1">
            {" "}
            Account{" "}
          </p>
          <h1 className="text-2xl md:text-4xl font-bold text-[#E8EDEC]">
            {" "}
            Account Setting{" "}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Signed in as <span className="text-gray-300"> {user?.email} </span>
          </p>
        </div>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="bg-[#0F1F1D] border border-white/10 rounded-2xl p-6 md:p-8 flex flex-col gap-4"
        >
          <h2 className="font-bold text-lg text-[#E8EDEC]">Change Password</h2>
          {/* current password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-gray-400 font-medium">
              {" "}
              Current Password{" "}
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
              autoComplete="current-password"
            />
          </div>
          {/* new password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-gray-400 font-medium">
              {" "}
              New Password{" "}
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
              autoComplete="new-password"
            />
          </div>
          {/* confirm new password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-gray-400 font-medium">
              {" "}
              Current Password{" "}
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
              autoComplete="new-password"
            />
          </div>

          {pwError && (
            <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-2">
              {pwError}{" "}
            </p>
          )}

          <button
            type="submit"
            disabled={pwLoading}
            className="self-start px-6 py-3 rounded-lg bg-[#44ACFF] text-[#091413] font-semibold hover:bg-[#5FB8FF] transition-colors disabled:opacity-50 btn-press"
          >
            {pwLoading ? "Updating..." : "Update Password"}
          </button>
        </form>

        {/* Danger Zone */}
        {/* Danger zone */}
        <div className="bg-[#0F1F1D] border border-red-500/20 rounded-2xl p-6 md:p-8 flex flex-col gap-4">
          <h2 className="font-bold text-lg text-red-400"> Delete Account </h2>
          <p className="text-gray-400 text-sm leading-relaxed">
            This permanently deletes your profile and all your calculation
            history. It can't be undone.
          </p>

          {!showDelete ? (
            <button
              onClick={() => setShowDelete(true)}
              className="self-start px-6 py-3 rounded-lg border border-red-500/30 text-red-400 font-semibold hover:bg-red-500/10 transition-colors"
            >
              Delete My Account
            </button>
          ) : (
            <form onSubmit={handleDelete} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  {" "}
                  Your Password{" "}
                </label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className={inputClass}
                  autoComplete="current-password"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm text-gray-400 font-medium">
                  Type{" "}
                  <span className="text-red-400 font-semibold">DELETE</span> to
                  confirm
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className={inputClass}
                />
              </div>

              {delError && (
                <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-2">
                  {" "}
                  {delError}{" "}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={deleteLoading}
                  className="px-6 py-3 rounded-lg bg-red-500 text-white font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {deleteLoading ? "Deleting..." : "Permanently Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDelete(false);
                    setDeletePassword("");
                    setConfirmText("");
                    setDelError("");
                  }}
                  className="px-6 py-3 rounded-lg border border-white/15 text-[#E8EDEC] font-semibold hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <Link to="/profile" className="text-sm text-[#44ACFF] hover:underline">
          ← Back to Profile
        </Link>
      </div>
    </div>
  );
};

export default AccountSetting;