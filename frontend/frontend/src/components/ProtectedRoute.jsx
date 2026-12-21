import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sprout } from "lucide-react";

export default function ProtectedRoute({ children }) {
  const { currentUser, userData, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-green-950 text-white font-sans">
        <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-2xl p-4 shadow-lg shadow-green-500/20 mb-4 animate-spin-slow">
          <Sprout size={40} className="text-green-950" />
        </div>
        <div className="w-12 h-1 border-t-2 border-green-400 rounded animate-pulse"></div>
        <p className="mt-3 text-green-200/70 text-sm tracking-widest uppercase">Loading farm data...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (userData?.disabled) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-red-950 via-gray-900 to-black text-white font-sans p-6 text-center">
        <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-3xl max-w-md shadow-lg space-y-4">
          <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286Zm0 13.036h.008v.008H12v-.008Z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-red-200">Account Disabled</h2>
          <p className="text-sm text-gray-400 leading-relaxed">
            Your AgriEasy account has been disabled by the system administrator. Please contact administrator support if you believe this is an error.
          </p>
          <button 
            onClick={async () => {
              await logout();
              window.location.href = "/login";
            }}
            className="w-full py-2.5 bg-red-650 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow cursor-pointer"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  // Role separation checks
  const isAdminPath = location.pathname === "/admin-dashboard";
  const isFarmerPath = ["/dashboard", "/predict", "/weather", "/planting-calendar"].includes(location.pathname);

  if (userData?.role === "admin" && isFarmerPath) {
    return <Navigate to="/admin-dashboard" replace />;
  }
  if (userData?.role === "farmer" && isAdminPath) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
