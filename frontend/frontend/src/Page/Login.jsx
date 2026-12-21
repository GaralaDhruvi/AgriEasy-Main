import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sprout, LogIn, Mail, Lock, AlertCircle, ArrowRight, CheckCircle2, X } from "lucide-react";

export default function Login() {
  const location = useLocation();
  const [successMessage, setSuccessMessage] = useState(location.state?.message || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Forgot Password modal states
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const { currentUser, login, resetPassword, isConfigured } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      const isAdmin = currentUser.email?.toLowerCase() === "adminofficial@gmail.com";
      navigate(isAdmin ? "/admin-dashboard" : "/dashboard");
    }
  }, [currentUser, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return setError("Please fill in all fields.");
    }
    try {
      setError("");
      setLoading(true);
      await login(email, password);
      const isAdmin = email.toLowerCase() === "adminofficial@gmail.com";
      navigate(isAdmin ? "/admin-dashboard" : "/dashboard");
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Failed to log in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetEmail) {
      return setResetError("Please enter your email address.");
    }
    try {
      setResetError("");
      setResetMessage("");
      setResetLoading(true);
      await resetPassword(resetEmail);
      setResetMessage("Password reset email sent! Please check your inbox.");
    } catch (err) {
      console.error(err);
      setResetError(err.message || "Failed to trigger reset. Verify account email.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-950 via-green-900 to-teal-950 p-4 font-sans">
      {/* Background abstract glowing circles */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-green-500 rounded-full filter blur-[120px] opacity-20 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-400 rounded-full filter blur-[150px] opacity-20 pointer-events-none"></div>

      <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 hover:border-white/30">
        <div className="p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-2xl p-3 shadow-lg shadow-green-500/20 mb-3 animate-bounce-slow">
              <Sprout size={32} className="text-green-950" />
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">AgriEasy</h2>
            <p className="text-green-200/70 text-sm mt-1">AI-Powered Agricultural Intelligence</p>
          </div>

          {!isConfigured && (
            <div className="mb-6 bg-white/5 border border-white/10 p-3.5 rounded-xl space-y-2.5">
              <div className="flex items-start gap-2 text-amber-200 text-xs">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Running in Demo Mode</p>
                  <p className="mt-0.5 text-[10px]">Firebase is offline. Select a role below to auto-populate credentials and test.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("mock_user");
                    localStorage.removeItem("mock_user_data");
                    setEmail("farmer@agrieasy.com");
                    setPassword("password123");
                  }}
                  className="flex-1 py-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/20 text-xs font-semibold rounded-lg transition cursor-pointer"
                >
                  🧑‍🌾 Farmer Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem("mock_user");
                    localStorage.removeItem("mock_user_data");
                    setEmail("adminofficial@gmail.com");
                    setPassword("password123");
                  }}
                  className="flex-1 py-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/20 text-xs font-semibold rounded-lg transition cursor-pointer"
                >
                  👑 Admin Login
                </button>
              </div>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 bg-green-500/10 border border-green-500/30 text-green-200 text-sm p-3 rounded-lg flex items-center gap-2 animate-pulse">
              <CheckCircle2 size={18} className="shrink-0 text-green-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-200 text-sm p-3 rounded-lg flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-green-100 mb-1.5">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-green-300/60">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@farm.com"
                  className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-green-100 mb-1.5">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-green-300/60">
                  <Lock size={18} />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-green-200/80">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" className="rounded border-white/10 bg-white/5 text-green-500 focus:ring-0 focus:ring-offset-0" />
                <span>Remember me</span>
              </label>
              <button 
                type="button" 
                onClick={() => { setResetEmail(""); setResetMessage(""); setResetError(""); setShowResetModal(true); }} 
                className="hover:text-green-300 transition bg-transparent border-0 cursor-pointer text-xs text-green-200/80"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 mt-2 bg-gradient-to-r from-green-500 to-teal-400 text-green-950 font-semibold rounded-xl shadow-lg hover:from-green-400 hover:to-teal-300 hover:shadow-green-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-green-950 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Sign In</span>
                  <LogIn size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-green-200/60">
            Don't have an account?{" "}
            <Link to="/register" className="text-green-400 hover:text-green-300 font-semibold transition flex items-center justify-center gap-1 mt-1 group">
              <span>Register Your Farm</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition" />
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-gradient-to-b from-green-950 via-green-900 to-teal-950 border border-white/20 rounded-2xl shadow-2xl overflow-hidden max-w-sm w-full animate-scale-in">
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <h3 className="font-bold text-white text-base">Reset Password</h3>
                <button 
                  type="button" 
                  onClick={() => setShowResetModal(false)}
                  className="text-white/60 hover:text-white bg-white/5 hover:bg-white/10 p-1.5 rounded-lg transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {resetMessage && (
                <div className="bg-green-500/10 border border-green-500/30 text-green-200 text-xs p-3 rounded-lg flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-green-400 shrink-0" />
                  <span>{resetMessage}</span>
                </div>
              )}

              {resetError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs p-3 rounded-lg flex items-center gap-2">
                  <AlertCircle size={16} className="text-red-400 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              <p className="text-[11px] text-green-200/60 leading-relaxed">
                Enter your account email below. We'll send you a secure link to reset your password and restore access to your farm dashboard.
              </p>

              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@farm.com"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full py-2.5 bg-gradient-to-r from-green-500 to-teal-400 text-green-950 font-bold rounded-xl text-xs shadow hover:from-green-400 hover:to-teal-350 transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {resetLoading ? (
                    <div className="w-4 h-4 border-2 border-green-950 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : (
                    "Send Reset Link"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
