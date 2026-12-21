import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sprout, UserPlus, Mail, Lock, User, Home, MapPin, Minimize2, AlertCircle, ArrowLeft } from "lucide-react";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [farmName, setFarmName] = useState("");
  const [location, setLocation] = useState("");
  const [landSize, setLandSize] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { currentUser, register, logout, isConfigured } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || !name || !farmName || !location || !landSize) {
      return setError("Please fill in all fields.");
    }
    try {
      setError("");
      setLoading(true);
      await register(email, password, {
        name,
        farmName,
        location,
        landSize: landSize.includes("acres") ? landSize : `${landSize} acres`
      });
      // Force user to log in manually after registration
      await logout();
      navigate("/login", { 
        state: { message: "Registration successful! Please sign in with your credentials." } 
      });
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Failed to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-950 via-green-900 to-teal-950 p-4 font-sans">
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-green-500 rounded-full filter blur-[120px] opacity-20 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-400 rounded-full filter blur-[150px] opacity-20 pointer-events-none"></div>

      <div className="w-full max-w-lg bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden my-8 transition-all duration-300 hover:border-white/30">
        <div className="p-8">
          <div className="flex flex-col items-center mb-6">
            <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-2xl p-3 shadow-lg shadow-green-500/20 mb-3 animate-bounce-slow">
              <Sprout size={32} className="text-green-950" />
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Register Farm</h2>
            <p className="text-green-200/70 text-sm mt-1">Get custom insights for your crops</p>
          </div>

          {!isConfigured && (
            <div className="mb-6 bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs p-3 rounded-lg flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Running in Demo Mode</p>
                <p className="mt-0.5">Firebase is not configured. Account details will be saved to LocalStorage for this demonstration.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-200 text-sm p-3 rounded-lg flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Your Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <User size={16} />
                  </span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Farmer"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@farm.com"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <Lock size={16} />
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Farm Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <Home size={16} />
                  </span>
                  <input
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="Green Valley Farm"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Farm Location</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <MapPin size={16} />
                  </span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Midwest Region, US"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-green-100 mb-1">Total Land Size</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-green-300/60">
                    <Minimize2 size={16} />
                  </span>
                  <input
                    type="text"
                    value={landSize}
                    onChange={(e) => setLandSize(e.target.value)}
                    placeholder="e.g. 185 acres"
                    className="w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-green-300/30 focus:outline-none focus:ring-2 focus:ring-green-400/50 focus:border-green-400 transition text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 mt-4 bg-gradient-to-r from-green-500 to-teal-400 text-green-950 font-semibold rounded-xl shadow-lg hover:from-green-400 hover:to-teal-300 hover:shadow-green-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-green-950 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Create Account</span>
                  <UserPlus size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-green-200/60">
            Already have an account?{" "}
            <Link to="/login" className="text-green-400 hover:text-green-300 font-semibold transition flex items-center justify-center gap-1 mt-1 group">
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
