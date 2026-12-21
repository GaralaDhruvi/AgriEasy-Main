import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sprout, ArrowRight, ShieldCheck, Sparkles, CloudSun, CalendarDays, BarChart4 } from "lucide-react";

export default function LandingPage() {
  const { currentUser, userData } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-950 via-green-900 to-teal-950 text-white font-sans overflow-x-hidden">
      {/* Background glowing decorations */}
      <div className="absolute top-0 left-1/4 w-[450px] h-[450px] bg-green-500 rounded-full filter blur-[150px] opacity-15 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-teal-400 rounded-full filter blur-[180px] opacity-10 pointer-events-none"></div>

      {/* Navigation Header */}
      <header className="border-b border-white/10 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-xl p-2 shadow-lg">
              <Sprout size={22} className="text-green-950" />
            </div>
            <span className="font-extrabold text-xl tracking-wider text-yellow-400">AgriEasy</span>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <button 
                onClick={() => navigate(userData?.role === "admin" ? "/admin-dashboard" : "/dashboard")}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-green-950/50 transition cursor-pointer"
              >
                <span>Go to Dashboard</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <Link to="/login" className="text-sm font-semibold text-green-200 hover:text-white transition">
                  Sign In
                </Link>
                <Link 
                  to="/register" 
                  className="px-5 py-2.5 bg-white text-green-950 font-bold rounded-xl text-sm hover:bg-green-50 active:scale-95 transition shadow-md"
                >
                  Register Farm
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs font-semibold text-green-300 mb-6 backdrop-blur-md">
          <Sparkles size={14} />
          <span>Next Generation AI Farming Assist Engine</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight leading-tight max-w-4xl mx-auto">
          Intelligent Decisions for <span className="bg-gradient-to-r from-green-400 via-teal-300 to-yellow-300 bg-clip-text text-transparent">Better Crop Yields</span>
        </h1>
        
        <p className="text-green-100/70 text-lg md:text-xl mt-6 max-w-2xl mx-auto font-light leading-relaxed">
          Diagnose leaf illness instantly using computerized intelligence, monitor field soil dynamics, predict seasonal outputs, and schedule farm tasks seamlessly.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row justify-center items-center gap-4">
          <Link 
            to={currentUser ? "/dashboard" : "/register"}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold rounded-xl shadow-xl shadow-green-950/50 hover:shadow-green-500/20 transition-all cursor-pointer transform hover:-translate-y-0.5"
          >
            <span>Start Free Journey</span>
            <ArrowRight size={18} />
          </Link>
          <a 
            href="#features"
            className="w-full sm:w-auto px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl font-bold transition"
          >
            Explore Capabilities
          </a>
        </div>
      </section>

      {/* Product Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-white">Advanced Agro-Tech Platform</h2>
          <p className="text-green-200/50 text-sm mt-2">Empowering growers with predictive analytics</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 hover:border-green-500/30 transition duration-300 flex flex-col justify-between">
            <div>
              <div className="bg-green-500/10 text-green-400 p-3.5 rounded-2xl w-fit mb-6">
                <Sparkles size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">AI Image Diagnostics</h3>
              <p className="text-green-100/60 text-sm leading-relaxed">
                Scan leaf specimens using your phone camera. Our neural network diagnoses rust, mosaic, yellow syndrome, and red rot instantly.
              </p>
            </div>
            <div className="mt-8 text-xs font-semibold text-green-300 flex items-center gap-1">
              <span>96.4% Precision Rating</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 hover:border-green-500/30 transition duration-300 flex flex-col justify-between">
            <div>
              <div className="bg-teal-500/10 text-teal-400 p-3.5 rounded-2xl w-fit mb-6">
                <BarChart4 size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">Crop Inventory & Yield</h3>
              <p className="text-green-100/60 text-sm leading-relaxed">
                Map out active plots and acreage details. The engine computes dynamic production yield forecasts using local metrics.
              </p>
            </div>
            <div className="mt-8 text-xs font-semibold text-teal-300 flex items-center gap-1">
              <span>Dynamic Data Calculations</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 hover:border-green-500/30 transition duration-300 flex flex-col justify-between">
            <div>
              <div className="bg-yellow-500/10 text-yellow-400 p-3.5 rounded-2xl w-fit mb-6">
                <CalendarDays size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">Operations Calendar</h3>
              <p className="text-green-100/60 text-sm leading-relaxed">
                Schedule fertilization, irrigation, and weeding events. Keep track of operations with live sync to your profile records.
              </p>
            </div>
            <div className="mt-8 text-xs font-semibold text-yellow-300 flex items-center gap-1">
              <span>Auto Notification Triggers</span>
            </div>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/20 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-700 p-1.5 rounded-lg">
              <Sprout size={18} />
            </div>
            <span className="font-extrabold text-sm text-yellow-400 tracking-wider">AgriEasy © 2026</span>
          </div>
          <p className="text-xs text-green-200/40">
            Engineered with deep learning algorithms for sustainable agriculture.
          </p>
        </div>
      </footer>
    </div>
  );
}
