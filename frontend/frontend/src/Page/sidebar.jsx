import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  Upload, 
  History, 
  Calendar, 
  Cloud, 
  Settings, 
  LogOut, 
  Home, 
  Sprout, 
  Menu, 
  X,
  User
} from "lucide-react";

export default function Sidebar() {
  const { userData, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const navLinks = userData?.role === "admin"
    ? [
        { name: "Admin Dashboard", path: "/admin-dashboard", icon: Home },
        { name: "System Scans History", path: "/previous-scans", icon: History },
        { name: "Settings", path: "/settings", icon: Settings }
      ]
    : [
        { name: "Dashboard", path: "/dashboard", icon: Home },
        { name: "Crop Analysis", path: "/predict", icon: Upload },
        { name: "Previous Scans", path: "/previous-scans", icon: History },
        { name: "Planting Calendar", path: "/planting-calendar", icon: Calendar },
        { name: "Weather Forecast", path: "/weather", icon: Cloud },
        { name: "Settings", path: "/settings", icon: Settings }
      ];

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="md:hidden flex justify-between items-center bg-gradient-to-r from-green-950 to-green-900 text-white p-4 sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-lg p-1.5 shadow-md">
            <Sprout size={18} className="text-green-950" />
          </div>
          <span className="font-extrabold text-lg text-yellow-400 tracking-wide">AgriEasy</span>
        </div>
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="text-white hover:text-green-300 transition"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Container */}
      <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-gradient-to-b from-green-950 via-green-900 to-teal-950 text-white p-6 flex flex-col justify-between transform transition-transform duration-300 md:relative md:translate-x-0 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div>
          {/* Logo Brand Header */}
          <div className="flex items-center gap-3 mb-10">
            <div className="bg-gradient-to-tr from-green-400 to-teal-300 rounded-2xl p-2.5 shadow-lg shadow-green-500/20">
              <Sprout size={26} className="text-green-950" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-yellow-400 tracking-wide">AgriEasy</h2>
              <p className="text-green-200/50 text-xs">Agri Scan AI Engine</p>
            </div>
          </div>

          {/* Navigation Links */}
          <ul className="space-y-1.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <li key={link.path}>
                  <Link 
                    to={link.path} 
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium transition duration-300 group ${
                      isActive 
                        ? "bg-gradient-to-r from-green-500/20 to-teal-500/10 border border-green-500/30 text-green-300" 
                        : "hover:bg-white/5 text-green-200/75 hover:text-white"
                    }`}
                  >
                    <Icon 
                      size={20} 
                      className={`transition duration-300 ${
                        isActive ? "text-green-400" : "text-green-300/50 group-hover:text-green-300"
                      }`} 
                    />
                    <span>{link.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bottom Profile & Logout section */}
        <div className="border-t border-white/10 pt-5 mt-6 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="bg-gradient-to-tr from-green-600 to-teal-500 p-2 rounded-xl text-white shadow-inner">
              <User size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-yellow-400 truncate">
                {userData?.name || "Farmer"}
              </p>
              <p className="text-xs text-green-200/50 truncate">
                {userData?.farmName || "My Farm"}
              </p>
            </div>
          </div>

          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-red-300 hover:bg-red-500/10 hover:text-red-200 transition duration-300 cursor-pointer"
          >
            <LogOut size={20} className="text-red-400" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-xs md:hidden"
        ></div>
      )}
    </>
  );
}
