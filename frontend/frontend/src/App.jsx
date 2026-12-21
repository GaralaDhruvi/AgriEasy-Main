import React from "react";
import { BrowserRouter as Router, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./Page/dashboard";
import Predictor from "./Page/Predictor";
import Sidebar from "./Page/sidebar";
import WeatherSearch from "./Page/wetherForecast";
import Login from "./Page/Login";
import Register from "./Page/Register";
import PreviousScans from "./Page/PreviousScans";
import PlantingCalendar from "./Page/PlantingCalendar";
import Settings from "./Page/Settings";
import LandingPage from "./Page/LandingPage";
import AdminDashboard from "./Page/AdminDashboard";

function Layout() {
  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-green-50/30">
      <Sidebar />
      <div className="flex-1 overflow-x-hidden">
        <Outlet />
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes with Sidebar Layout */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin-dashboard" element={<AdminDashboard />} />
            <Route path="/predict" element={<Predictor />} />
            <Route path="/weather" element={<WeatherSearch />} />
            <Route path="/previous-scans" element={<PreviousScans />} />
            <Route path="/planting-calendar" element={<PlantingCalendar />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
