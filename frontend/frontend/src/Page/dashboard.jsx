import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db, isConfigured } from "../firebase";
import { collection, getDocs, query, where, addDoc, doc, deleteDoc } from "firebase/firestore";
import axios from "axios";
import {
  Home,
  Upload,
  BarChart2,
  Calendar,
  Cloud,
  Bell,
  Thermometer,
  Droplets,
  Wind,
  Sun,
  TrendingUp,
  AlertTriangle,
  Check,
  ArrowUpRight,
  Sprout,
  Plus,
  Trash2,
  X,
  Compass,
  History,
  User
} from "lucide-react";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const { currentUser, userData } = useAuth();
  
  // Dynamic Lists states
  const [crops, setCrops] = useState([]);
  const [soil, setSoil] = useState([]);
  const [recentScans, setRecentScans] = useState([]);
  const [weatherForecast, setWeatherForecast] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allScans, setAllScans] = useState([]);
  const [allSchedules, setAllSchedules] = useState([]);
  
  // Modals and Forms states
  const [showCropModal, setShowCropModal] = useState(false);
  const [showSoilModal, setShowSoilModal] = useState(false);
  const [cropLoading, setCropLoading] = useState(false);
  const [soilLoading, setSoilLoading] = useState(false);
  
  // Crop Form
  const [cropName, setCropName] = useState("");
  const [cropArea, setCropArea] = useState("");
  const [cropHealth, setCropHealth] = useState("Good");
  const [cropAction, setCropAction] = useState("");
  
  // Soil Form
  const [fieldName, setFieldName] = useState("");
  const [soilMoisture, setSoilMoisture] = useState("Optimal");
  const [soilPh, setSoilPh] = useState("6.5");
  const [soilNutrients, setSoilNutrients] = useState("Good");

  // Local Weather state
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const API_KEY = "ef331e5c5cd2eb9c2359c443f0b54cc0";

  // Load weather and forecast based on registered location or geo coordinates
  const fetchWeather = async () => {
    try {
      setWeatherLoading(true);
      let weatherUrl = "";
      let forecastUrl = "";
      
      if (userData?.location) {
        weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${userData.location}&appid=${API_KEY}&units=metric`;
        forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${userData.location}&appid=${API_KEY}&units=metric`;
      } else if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              const wRes = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`);
              setWeather(wRes.data);
              const fRes = await axios.get(`https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`);
              processForecast(fRes.data.list);
            } catch (err) {
              console.error("Coords forecast error:", err);
            }
          },
          async () => {
            const wRes = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=New Delhi&appid=${API_KEY}&units=metric`);
            setWeather(wRes.data);
            const fRes = await axios.get(`https://api.openweathermap.org/data/2.5/forecast?q=New Delhi&appid=${API_KEY}&units=metric`);
            processForecast(fRes.data.list);
          }
        );
        return;
      } else {
        weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=New Delhi&appid=${API_KEY}&units=metric`;
        forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=New Delhi&appid=${API_KEY}&units=metric`;
      }

      if (weatherUrl) {
        const wRes = await axios.get(weatherUrl);
        setWeather(wRes.data);
        const fRes = await axios.get(forecastUrl);
        processForecast(fRes.data.list);
      }
    } catch (err) {
      console.error("Error fetching dashboard weather:", err);
    } finally {
      setWeatherLoading(false);
    }
  };

  const processForecast = (list) => {
    if (!list) return;
    const daily = [];
    const days = {};
    for (let item of list) {
      const date = new Date(item.dt * 1000);
      const dayName = date.toLocaleDateString(undefined, { weekday: 'short' });
      const todayName = new Date().toLocaleDateString(undefined, { weekday: 'short' });
      if (dayName === todayName) continue;
      if (!days[dayName] && Object.keys(days).length < 4) {
        days[dayName] = true;
        daily.push({
          day: dayName,
          temp: `${Math.round(item.main.temp)}°C`,
          condition: item.weather[0].main,
          high: `${Math.round(item.main.temp_max)}°C`,
          low: `${Math.round(item.main.temp_min)}°C`
        });
      }
    }
    setWeatherForecast(daily);
  };

  const calculateYieldForecast = () => {
    if (crops.length === 0) return [];
    return crops.map((crop) => {
      const areaMatch = crop.area.match(/\d+/);
      const area = areaMatch ? parseInt(areaMatch[0], 10) : 0;
      
      let yieldPerAcre = 5;
      let unit = "units";
      let trend = "up";
      let change = "+2%";
      
      const name = crop.name.toLowerCase();
      if (name.includes("sugarcane")) {
        yieldPerAcre = 35;
        unit = "tons";
        trend = "up";
        change = "+4%";
      } else if (name.includes("wheat")) {
        yieldPerAcre = 52;
        unit = "bu";
        trend = "up";
        change = "+8%";
      } else if (name.includes("corn")) {
        yieldPerAcre = 165;
        unit = "bu";
        trend = crop.status === "warning" ? "down" : "up";
        change = crop.status === "warning" ? "-3%" : "+2%";
      } else if (name.includes("soybean")) {
        yieldPerAcre = 48;
        unit = "bu";
        trend = "up";
        change = "+5%";
      } else if (name.includes("alfalfa")) {
        yieldPerAcre = 4.5;
        unit = "tons";
        trend = crop.status === "danger" ? "down" : "up";
        change = crop.status === "danger" ? "-7%" : "+1%";
      }

      const totalYield = (area * yieldPerAcre).toFixed(0);
      
      return {
        crop: crop.name,
        current: `${totalYield} ${unit}/acre`,
        vsLastYear: change,
        trend: trend
      };
    });
  };

  // Fetch Crops, Soil, Scans, and Admin Data
  const loadDashboardData = async () => {
    if (!currentUser) return;
    try {
      if (userData?.role === "admin") {
        if (!isConfigured) {
          // Demo Admin Data fallback
          const mockUsers = [
            { id: "u1", name: "Ramesh Patel", farmName: "Patil Organic Farm", location: "Mumbai", landSize: "80 acres", email: "ramesh@patil.com", memberSince: "2024" },
            { id: "u2", name: "Devendra Singh", farmName: "Singh Wheat Fields", location: "New Delhi", landSize: "120 acres", email: "devendra@singh.com", memberSince: "2025" },
            { id: "u3", name: "Amit Sharma", farmName: "Sharma Cane Estate", location: "Pune", landSize: "65 acres", email: "amit@sharma.com", memberSince: "2026" }
          ];
          setAllUsers(mockUsers);

          const mockScans = [
            { id: "sc1", fileName: "rust_leaf_01.png", class_index: 4, confidence: 0.941, timestamp: "2026-07-08T14:32:00Z", userEmail: "ramesh@patil.com" },
            { id: "sc2", fileName: "healthy_sugarcane.jpg", class_index: 0, confidence: 0.982, timestamp: "2026-07-07T09:15:00Z", userEmail: "devendra@singh.com" },
            { id: "sc3", fileName: "mosaic_spots.jpeg", class_index: 3, confidence: 0.887, timestamp: "2026-07-06T11:45:00Z", userEmail: "amit@sharma.com" }
          ];
          setAllScans(mockScans);

          const mockSchedules = [
            { id: "sch1", crop: "Sugarcane", task: "Harvesting", date: "2026-07-15", notes: "First harvest cycle for Ramesh", completed: false, userEmail: "ramesh@patil.com" },
            { id: "sch2", crop: "Wheat", task: "Irrigation", date: "2026-07-20", notes: "Watering Devendra's fields", completed: false, userEmail: "devendra@singh.com" }
          ];
          setAllSchedules(mockSchedules);
        } else {
          // Fetch All Users
          const userSnap = await getDocs(collection(db, "users"));
          const fetchedUsers = [];
          userSnap.forEach(d => fetchedUsers.push({ id: d.id, ...d.data() }));
          setAllUsers(fetchedUsers);

          // Fetch All Scans
          const scanSnap = await getDocs(collection(db, "scans"));
          const fetchedScans = [];
          scanSnap.forEach(d => {
            const data = d.data();
            const userDoc = fetchedUsers.find(u => u.id === data.userId);
            fetchedScans.push({ 
              id: d.id, 
              ...data,
              userEmail: userDoc?.email || data.userId || "Unknown User"
            });
          });
          fetchedScans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
          setAllScans(fetchedScans);

          // Fetch All Schedules
          const schedSnap = await getDocs(collection(db, "schedules"));
          const fetchedScheds = [];
          schedSnap.forEach(d => {
            const data = d.data();
            const userDoc = fetchedUsers.find(u => u.id === data.userId);
            fetchedScheds.push({ 
              id: d.id, 
              ...data,
              userEmail: userDoc?.email || data.userId || "Unknown User" 
            });
          });
          fetchedScheds.sort((a, b) => new Date(a.date) - new Date(b.date));
          setAllSchedules(fetchedScheds);
        }
        return;
      }

      // Farmer logic (original logic)
      if (!isConfigured) {
        // Load crops from LocalStorage
        let localCrops = JSON.parse(localStorage.getItem(`crops_${currentUser.uid}`));
        if (!localCrops) {
          localCrops = [
            { id: "c1", name: "Sugarcane", area: "80 acres", health: "Good", nextAction: "Routine weeding in 3 days", status: "healthy" },
            { id: "c2", name: "Wheat", area: "65 acres", health: "Good", nextAction: "Harvest in 2 weeks", status: "healthy" },
            { id: "c3", name: "Corn", area: "45 acres", health: "Needs attention", nextAction: "Check for pests", status: "warning" }
          ];
          localStorage.setItem(`crops_${currentUser.uid}`, JSON.stringify(localCrops));
        }
        setCrops(localCrops);

        // Load soil from LocalStorage
        let localSoil = JSON.parse(localStorage.getItem(`soil_${currentUser.uid}`));
        if (!localSoil) {
          localSoil = [
            { id: "s1", field: "North Field", moisture: "Optimal", ph: "6.5", nutrients: "Good" },
            { id: "s2", field: "South Field", moisture: "Low", ph: "5.8", nutrients: "Needs nitrogen" }
          ];
          localStorage.setItem(`soil_${currentUser.uid}`, JSON.stringify(localSoil));
        }
        setSoil(localSoil);

        // Load recent scans
        const localScans = JSON.parse(localStorage.getItem(`scans_${currentUser.uid}`)) || [];
        setRecentScans(localScans.slice(0, 3));
      } else {
        // Real Firestore lookup
        // Crops
        const cropSnap = await getDocs(query(collection(db, "crops"), where("userId", "==", currentUser.uid)));
        const fetchedCrops = [];
        cropSnap.forEach(d => fetchedCrops.push({ id: d.id, ...d.data() }));
        if (fetchedCrops.length === 0) {
          const defaults = [
            { name: "Sugarcane", area: "80 acres", health: "Good", nextAction: "Routine weeding in 3 days", status: "healthy", userId: currentUser.uid },
            { name: "Wheat", area: "65 acres", health: "Good", nextAction: "Harvest in 2 weeks", status: "healthy", userId: currentUser.uid }
          ];
          for (let item of defaults) {
            const docRef = await addDoc(collection(db, "crops"), item);
            fetchedCrops.push({ id: docRef.id, ...item });
          }
        }
        setCrops(fetchedCrops);

        // Soil
        const soilSnap = await getDocs(query(collection(db, "soil"), where("userId", "==", currentUser.uid)));
        const fetchedSoil = [];
        soilSnap.forEach(d => fetchedSoil.push({ id: d.id, ...d.data() }));
        if (fetchedSoil.length === 0) {
          const defaults = [
            { field: "North Field", moisture: "Optimal", ph: "6.5", nutrients: "Good", userId: currentUser.uid },
            { field: "South Field", moisture: "Low", ph: "5.8", nutrients: "Needs nitrogen", userId: currentUser.uid }
          ];
          for (let item of defaults) {
            const docRef = await addDoc(collection(db, "soil"), item);
            fetchedSoil.push({ id: docRef.id, ...item });
          }
        }
        setSoil(fetchedSoil);

        // Scans
        const scanSnap = await getDocs(query(collection(db, "scans"), where("userId", "==", currentUser.uid)));
        const fetchedScans = [];
        scanSnap.forEach(d => fetchedScans.push({ id: d.id, ...d.data() }));
        fetchedScans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setRecentScans(fetchedScans.slice(0, 3));
      }
    } catch (err) {
      console.error("Failed to load dashboard statistics:", err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchWeather();
      loadDashboardData();
    }
  }, [currentUser, userData]);

  // Crop Submits
  const handleAddCrop = async (e) => {
    e.preventDefault();
    if (!cropName || !cropArea || !cropAction) return;

    setCropLoading(true);
    const newCrop = {
      name: cropName,
      area: cropArea.includes("acres") ? cropArea : `${cropArea} acres`,
      health: cropHealth,
      nextAction: cropAction,
      status: cropHealth === "Good" ? "healthy" : cropHealth === "Needs attention" ? "warning" : "danger",
      userId: currentUser.uid
    };

    try {
      if (!isConfigured) {
        const updated = [...crops, { id: `crop_${Date.now()}`, ...newCrop }];
        localStorage.setItem(`crops_${currentUser.uid}`, JSON.stringify(updated));
        setCrops(updated);
      } else {
        const docRef = await addDoc(collection(db, "crops"), newCrop);
        setCrops([...crops, { id: docRef.id, ...newCrop }]);
      }
      setCropName("");
      setCropArea("");
      setCropAction("");
      setShowCropModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setCropLoading(false);
    }
  };

  // Soil Submits
  const handleAddSoil = async (e) => {
    e.preventDefault();
    if (!fieldName || !soilPh) return;

    setSoilLoading(true);
    const newSoil = {
      field: fieldName,
      moisture: soilMoisture,
      ph: soilPh,
      nutrients: soilNutrients,
      userId: currentUser.uid
    };

    try {
      if (!isConfigured) {
        const updated = [...soil, { id: `soil_${Date.now()}`, ...newSoil }];
        localStorage.setItem(`soil_${currentUser.uid}`, JSON.stringify(updated));
        setSoil(updated);
      } else {
        const docRef = await addDoc(collection(db, "soil"), newSoil);
        setSoil([...soil, { id: docRef.id, ...newSoil }]);
      }
      setFieldName("");
      setSoilPh("6.5");
      setShowSoilModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSoilLoading(false);
    }
  };

  const deleteCrop = async (id, e) => {
    e.stopPropagation();
    try {
      if (!isConfigured) {
        const updated = crops.filter(c => c.id !== id);
        localStorage.setItem(`crops_${currentUser.uid}`, JSON.stringify(updated));
        setCrops(updated);
      } else {
        await deleteDoc(doc(db, "crops", id));
        setCrops(crops.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSoil = async (id, e) => {
    e.stopPropagation();
    try {
      if (!isConfigured) {
        const updated = soil.filter(s => s.id !== id);
        localStorage.setItem(`soil_${currentUser.uid}`, JSON.stringify(updated));
        setSoil(updated);
      } else {
        await deleteDoc(doc(db, "soil", id));
        setSoil(soil.filter(s => s.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getDiseaseName = (classIndex) => {
    const list = { 0: "Healthy", 1: "Yellow Leaf Syndrome", 2: "Red Rot", 3: "Mosaic Virus", 4: "Rust" };
    return list[classIndex] || `Class ${classIndex}`;
  };

  const getDashboardAlerts = () => {
    const alertsList = [];
    crops.forEach(c => {
      if (c.status === "danger") {
        alertsList.push({ id: `a_${c.id}`, type: "danger", message: `${c.name} health critical - disease treatment recommended`, time: "Just now" });
      } else if (c.status === "warning") {
        alertsList.push({ id: `a_${c.id}`, type: "warning", message: `${c.name} shows warning symptoms: ${c.nextAction}`, time: "Today" });
      }
    });

    recentScans.forEach(s => {
      if (s.class_index !== 0) {
        alertsList.push({
          id: `as_${s.id}`,
          type: "danger",
          message: `${getDiseaseName(s.class_index)} detected in leaf scan: ${s.fileName}`,
          time: new Date(s.timestamp).toLocaleDateString()
        });
      }
    });

    if (alertsList.length === 0) {
      alertsList.push({ id: "a_ok", type: "success", message: "All crop modules report healthy conditions.", time: "Ongoing" });
    }
    return alertsList;
  };

  const activeAlerts = getDashboardAlerts();

  if (userData?.role === "admin") {
    return (
      <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
        {/* Top Banner Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-gray-800 tracking-tight">
              👑 System Administrator Portal
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Global Platform Overview and Farmer Registration Metrics
            </p>
          </div>
          <div className="bg-gradient-to-r from-teal-800 to-green-800 text-white px-5 py-3 rounded-2xl shadow-md border border-green-700/30 flex items-center gap-3 shrink-0">
            <span className="text-3xl font-bold">🛡️</span>
            <div>
              <p className="text-lg font-extrabold">System Health</p>
              <p className="text-xs text-green-200 capitalize">100% Operational</p>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Card 1: Registered Farmers */}
          <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Registered Farmers</h3>
                <p className="text-3xl font-black text-gray-800 mt-1">{allUsers.length}</p>
              </div>
              <div className="bg-green-50 text-green-600 p-2.5 rounded-xl">
                <User size={20} />
              </div>
            </div>
            <div className="mt-6 border-t border-gray-50 pt-4 flex justify-between text-xs text-gray-500">
              <span>Platform users: {allUsers.length}</span>
              <span>Online database</span>
            </div>
          </div>

          {/* Card 2: Scans */}
          <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Leaf Diagnostics Run</h3>
                <p className="text-3xl font-black text-gray-800 mt-1">{allScans.length}</p>
              </div>
              <div className="bg-teal-50 text-teal-600 p-2.5 rounded-xl">
                <Sparkles size={20} />
              </div>
            </div>
            <div className="mt-6 border-t border-gray-50 pt-4 flex justify-between text-xs text-gray-500">
              <span>Disease detections logged</span>
            </div>
          </div>

          {/* Card 3: Task Schedules */}
          <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Scheduled Farm Operations</h3>
                <p className="text-3xl font-black text-gray-800 mt-1">{allSchedules.length}</p>
              </div>
              <div className="bg-yellow-50 text-yellow-600 p-2.5 rounded-xl">
                <Calendar size={20} />
              </div>
            </div>
            <div className="mt-6 border-t border-gray-50 pt-4 flex justify-between text-xs text-gray-500">
              <span>Active schedules in database</span>
            </div>
          </div>
        </div>

        {/* Farmer Accounts Directory */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden mb-8">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Farmers Registry</h2>
              <p className="text-gray-400 text-xs mt-0.5">Manage and view active platform farm accounts</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Farmer Name</th>
                  <th className="px-6 py-4">Farm Name</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Acreage Size</th>
                  <th className="px-6 py-4">Email Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-150/60 text-sm text-gray-700">
                {allUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                      No registered farmers found in database.
                    </td>
                  </tr>
                ) : (
                  allUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50/40 transition">
                      <td className="px-6 py-4 font-bold text-gray-800">{u.name}</td>
                      <td className="px-6 py-4 text-gray-600">{u.farmName}</td>
                      <td className="px-6 py-4 text-gray-500">{u.location}</td>
                      <td className="px-6 py-4 text-gray-500">{u.landSize || "N/A"}</td>
                      <td className="px-6 py-4 font-mono text-xs text-green-700">{u.email}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Recent Activity (2 column layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Global Recent Leaf Diagnoses */}
          <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-800">System AI Leaf Diagnostics</h2>
                <p className="text-gray-400 text-xs mt-0.5">Most recent Sugarcane scans across all users</p>
              </div>

              <div className="p-6 space-y-4 max-h-[300px] overflow-y-auto">
                {allScans.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No scans recorded globally in database.
                  </div>
                ) : (
                  allScans.slice(0, 5).map((scan) => {
                    const isHealthy = scan.class_index === 0;
                    return (
                      <div key={scan.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-green-100 transition">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl text-lg ${isHealthy ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                            {isHealthy ? "🌱" : "🍂"}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{scan.fileName || "leaf_image.jpg"}</p>
                            <p className="text-xs text-gray-400">
                              User: {scan.userEmail} | Diagnosed: {getDiseaseName(scan.class_index)} ({(scan.confidence * 100).toFixed(1)}%)
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(scan.timestamp).toLocaleDateString()}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-400">
              Platform diagnoses updated in real-time
            </div>
          </div>

          {/* Platform Operational Calendar */}
          <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-800">Global Operations Scheduled</h2>
                <p className="text-gray-400 text-xs mt-0.5">Farmer tasks calendar overview</p>
              </div>

              <div className="p-6 space-y-4 max-h-[300px] overflow-y-auto">
                {allSchedules.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No scheduled activities logged in system.
                  </div>
                ) : (
                  allSchedules.slice(0, 5).map((sched) => (
                    <div key={sched.id} className="flex items-center justify-between p-3 border-b border-gray-50 last:border-0">
                      <div>
                        <h3 className="font-semibold text-gray-800 capitalize">{sched.crop} - {sched.task}</h3>
                        <p className="text-xs text-gray-400">User: {sched.userEmail} | Date: {new Date(sched.date).toLocaleDateString()}</p>
                      </div>
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                        sched.completed ? "bg-green-50 text-green-700 border border-green-100" : "bg-yellow-50 text-yellow-700 border border-yellow-100"
                      }`}>
                        {sched.completed ? "Done" : "Pending"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-400">
              Operations logged dynamically across the network
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-800 tracking-tight">
            👨‍🌾 Welcome, {userData?.name || "Farmer"}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Operational Overview for <span className="font-semibold text-green-700">{userData?.farmName || "My Farm"}</span> ({userData?.location || "Region"})
          </p>
        </div>

        {weather ? (
          <div className="bg-gradient-to-r from-green-800 to-green-700 text-white px-5 py-3 rounded-2xl shadow-md border border-green-700/30 flex items-center gap-3 shrink-0">
            <span className="text-3xl font-bold">🌤️</span>
            <div>
              <p className="text-lg font-extrabold">{Math.round(weather.main.temp)}°C</p>
              <p className="text-xs text-green-200 capitalize">{weather.weather[0].description}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white px-5 py-3 rounded-2xl shadow border border-gray-100 flex items-center gap-2 shrink-0 animate-pulse text-gray-400">
            <Cloud size={20} />
            <span className="text-sm">Fetching forecast...</span>
          </div>
        )}
      </div>

      {/* Grid summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        
        {/* Farm Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Acreage Managed</h3>
              <p className="text-3xl font-black text-gray-800 mt-1">{userData?.landSize || "180 acres"}</p>
            </div>
            <div className="bg-green-50 text-green-600 p-2.5 rounded-xl">
              <Sprout size={20} />
            </div>
          </div>
          <div className="mt-6 border-t border-gray-50 pt-4 flex justify-between text-xs text-gray-500">
            <span>Crops Planted: {crops.length}</span>
            <span>Registered: {userData?.memberSince || "2026"}</span>
          </div>
        </div>

        {/* Local weather details */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Met Forecast</h3>
              <p className="text-lg font-bold text-gray-800 mt-2">
                {weather ? weather.name : "Local Station"}
              </p>
            </div>
            <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl">
              <Cloud size={20} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 text-center">
            <div className="bg-gray-50 p-2 rounded-xl border border-gray-100">
              <Thermometer size={14} className="mx-auto text-red-500 mb-1" />
              <p className="text-[10px] text-gray-400 font-semibold uppercase">Temp</p>
              <p className="text-xs font-bold text-gray-700">{weather ? `${Math.round(weather.main.temp)}°C` : "N/A"}</p>
            </div>
            <div className="bg-gray-50 p-2 rounded-xl border border-gray-100">
              <Droplets size={14} className="mx-auto text-blue-500 mb-1" />
              <p className="text-[10px] text-gray-400 font-semibold uppercase">Humid</p>
              <p className="text-xs font-bold text-gray-700">{weather ? `${weather.main.humidity}%` : "N/A"}</p>
            </div>
            <div className="bg-gray-50 p-2 rounded-xl border border-gray-100">
              <Wind size={14} className="mx-auto text-gray-500 mb-1" />
              <p className="text-[10px] text-gray-400 font-semibold uppercase">Wind</p>
              <p className="text-xs font-bold text-gray-700">{weather ? `${weather.wind.speed}m/s` : "N/A"}</p>
            </div>
          </div>
        </div>

        {/* Alert Summary Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 flex flex-col justify-between hover:shadow-md transition">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Alert Center</h3>
              <p className="text-3xl font-black text-gray-800 mt-1">
                {activeAlerts.filter(a => a.type !== "success").length}
              </p>
            </div>
            <div className="bg-yellow-50 text-yellow-600 p-2.5 rounded-xl">
              <Bell size={20} />
            </div>
          </div>

          <div className="mt-4 space-y-1.5 max-h-24 overflow-y-auto">
            {activeAlerts.slice(0, 2).map((alert) => (
              <div key={alert.id} className="flex gap-1.5 items-start text-xs">
                <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
                  alert.type === "danger" ? "bg-red-500" :
                  alert.type === "warning" ? "bg-yellow-500" : "bg-green-500"
                }`}></span>
                <p className="text-gray-600 leading-tight truncate" title={alert.message}>
                  {alert.message}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Crops Table Panel */}
      <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden mb-8">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Crop Inventory</h2>
            <p className="text-gray-400 text-xs mt-0.5">Active cultivation plots and diagnosis ratings</p>
          </div>
          <button 
            onClick={() => setShowCropModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl text-xs font-semibold shadow transition cursor-pointer"
          >
            <Plus size={14} /> Add Crop
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-4">Crop Type</th>
                <th className="px-6 py-4">Field Area</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Next Operation</th>
                <th className="px-6 py-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150/60 text-sm text-gray-700">
              {crops.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                    No crops configured. Click 'Add Crop' to register.
                  </td>
                </tr>
              ) : (
                crops.map((crop) => (
                  <tr key={crop.id} className="hover:bg-gray-50/40 transition">
                    <td className="px-6 py-4 font-bold text-gray-800">{crop.name}</td>
                    <td className="px-6 py-4 text-gray-500">{crop.area}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        crop.status === "healthy" ? "bg-green-50 text-green-700 border border-green-100" :
                        crop.status === "warning" ? "bg-yellow-50 text-yellow-700 border border-yellow-100" :
                        "bg-red-50 text-red-700 border border-red-100"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          crop.status === "healthy" ? "bg-green-500" :
                          crop.status === "warning" ? "bg-yellow-500" : "bg-red-500"
                        }`}></span>
                        {crop.health}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-medium">{crop.nextAction}</td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={(e) => deleteCrop(crop.id, e)}
                        className="text-gray-400 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-xl transition cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2x2 Details Grid: Soil, Yield, Weather, Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Soil Monitoring Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Soil Quality Indices</h2>
                <p className="text-gray-400 text-xs mt-0.5">Real-time pH, nutrient, and moisture tracking</p>
              </div>
              <button 
                onClick={() => setShowSoilModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-xl text-xs font-bold transition border border-green-100 cursor-pointer"
              >
                <Plus size={12} /> Add Field
              </button>
            </div>

            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wider pb-3">
                      <th className="pb-3 pr-4">Field Block</th>
                      <th className="pb-3 pr-4">Moisture</th>
                      <th className="pb-3 pr-4">pH Score</th>
                      <th className="pb-3 pr-4">Nutrient Status</th>
                      <th className="pb-3 text-center">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-600">
                    {soil.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-6 text-center text-gray-400 text-xs">
                          No soil indices tracked yet.
                        </td>
                      </tr>
                    ) : (
                      soil.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50/20">
                          <td className="py-3 pr-4 font-semibold text-gray-700">{item.field}</td>
                          <td className="py-3 pr-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                              item.moisture === "Optimal" ? "bg-green-50 text-green-800" :
                              item.moisture === "Low" ? "bg-amber-50 text-amber-800" :
                              "bg-blue-50 text-blue-800"
                            }`}>
                              {item.moisture}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-bold text-gray-700">{item.ph}</td>
                          <td className="py-3 pr-4 text-gray-500">{item.nutrients}</td>
                          <td className="py-3 text-center">
                            <button 
                              onClick={(e) => deleteSoil(item.id, e)}
                              className="text-gray-400 hover:text-red-500 p-1 rounded transition cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-400">
            Update soil data periodically to refresh recommendations
          </div>
        </div>

        {/* Yield Forecast Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-800">Dynamic Yield Forecast</h2>
              <p className="text-gray-400 text-xs mt-0.5">Estimated output mapped to active crop acreage</p>
            </div>

            <div className="p-6 space-y-4 max-h-[260px] overflow-y-auto">
              {calculateYieldForecast().length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  No crops found. Add crops to calculate yield forecasts.
                </div>
              ) : (
                calculateYieldForecast().map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border-b border-gray-50 last:border-0">
                    <div>
                      <h3 className="font-semibold text-gray-800 capitalize">{item.crop}</h3>
                      <p className="text-xs text-gray-500">Projected Yield: {item.current}</p>
                    </div>
                    <div className="flex items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.trend === 'up' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {item.vsLastYear}
                        <ArrowUpRight size={12} className={`ml-0.5 ${item.trend === 'up' ? '' : 'transform rotate-90'}`} />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-400">
            Yield estimates are computed based on acreage
          </div>
        </div>

        {/* Extended Weather Forecast Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-800">Extended 4-Day Outlook</h2>
              <p className="text-gray-400 text-xs mt-0.5">Agricultural weather outlook</p>
            </div>

            <div className="p-6">
              {weatherForecast.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Forecast data currently loading or geolocation coordinates blocked.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-3 text-center">
                  {weatherForecast.map((day, index) => (
                    <div key={index} className="p-3 border border-gray-100 rounded-2xl bg-gray-50/50 flex flex-col items-center">
                      <p className="text-xs font-bold text-gray-500 uppercase">{day.day}</p>
                      <div className="my-2.5 text-2xl">
                        {day.condition.toLowerCase().includes('sun') || day.condition.toLowerCase().includes('clear') ? 
                          "☀️" : 
                          day.condition.toLowerCase().includes('cloud') ? 
                          "☁️" : 
                          "🌧️"}
                      </div>
                      <p className="text-sm font-extrabold text-gray-800">{day.temp}</p>
                      <p className="text-[10px] text-gray-400">H: {day.high} L: {day.low}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="p-4 bg-gray-50 border-t text-center text-xs text-gray-400">
            Weather alerts updated dynamically
          </div>
        </div>

        {/* Recent Scans / AI Activity Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-100/60 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Recent AI Leaf Scans</h2>
                <p className="text-gray-400 text-xs mt-0.5">Most recent Sugarcane illness scans from Predictor</p>
              </div>
              <Link 
                to="/previous-scans" 
                className="text-xs text-green-700 hover:text-green-800 hover:underline font-bold flex items-center gap-0.5"
              >
                View History <History size={12} />
              </Link>
            </div>

            <div className="p-6 space-y-4">
              {recentScans.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  No scans recorded. Go to the <Link to="/predict" className="text-green-700 font-semibold underline">Crop Analysis</Link> tab to run a leaf diagnosis.
                </div>
              ) : (
                recentScans.map((scan) => {
                  const isHealthy = scan.class_index === 0;
                  return (
                    <div key={scan.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-green-100 transition">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl text-lg ${isHealthy ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                          {isHealthy ? "🌱" : "🍂"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 text-sm">{scan.fileName || "leaf_image.jpg"}</p>
                          <p className="text-xs text-gray-400">Diagnosis: {getDiseaseName(scan.class_index)} ({(scan.confidence * 100).toFixed(1)}%)</p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">{new Date(scan.timestamp).toLocaleDateString()}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-4 bg-gray-50 border-t text-center text-xs text-green-600">
            © 2026 AgroScan AI Systems
          </div>
        </div>

      </div>

      {/* Crop Modal Dialogue */}
      {showCropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale-in">
            <div className="bg-gradient-to-r from-green-800 to-green-700 p-5 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">Add New Crop</h3>
              <button onClick={() => setShowCropModal(false)} className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition cursor-pointer">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAddCrop} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Crop Variety</label>
                <input 
                  type="text" 
                  value={cropName} 
                  onChange={(e) => setCropName(e.target.value)}
                  placeholder="e.g. Sugarcane"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Area (Acres)</label>
                <input 
                  type="number" 
                  value={cropArea} 
                  onChange={(e) => setCropArea(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Health Status</label>
                <select 
                  value={cropHealth} 
                  onChange={(e) => setCropHealth(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                >
                  <option value="Good">Good 🌱</option>
                  <option value="Needs attention">Needs attention ⚠</option>
                  <option value="Poor">Poor 🍂</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Next Operation</label>
                <input 
                  type="text" 
                  value={cropAction} 
                  onChange={(e) => setCropAction(e.target.value)}
                  placeholder="e.g. Fertilize next week"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button 
                  type="button" 
                  onClick={() => setShowCropModal(false)}
                  className="px-4 py-2 border rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={cropLoading}
                  className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl text-sm font-semibold shadow cursor-pointer flex items-center gap-1.5"
                >
                  {cropLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : "Add Crop"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Soil Modal Dialogue */}
      {showSoilModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale-in">
            <div className="bg-gradient-to-r from-green-800 to-green-700 p-5 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">Add Soil Record</h3>
              <button onClick={() => setShowSoilModal(false)} className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition cursor-pointer">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAddSoil} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Field Block Name</label>
                <input 
                  type="text" 
                  value={fieldName} 
                  onChange={(e) => setFieldName(e.target.value)}
                  placeholder="e.g. West Field"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Moisture Level</label>
                <select 
                  value={soilMoisture} 
                  onChange={(e) => setSoilMoisture(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                >
                  <option value="Optimal">Optimal</option>
                  <option value="Low">Low</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">pH Level</label>
                <input 
                  type="number" 
                  step="0.1" 
                  min="0" 
                  max="14"
                  value={soilPh} 
                  onChange={(e) => setSoilPh(e.target.value)}
                  placeholder="e.g. 6.5"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Nutrient Level</label>
                <input 
                  type="text" 
                  value={soilNutrients} 
                  onChange={(e) => setSoilNutrients(e.target.value)}
                  placeholder="e.g. Good, Needs nitrogen"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 text-sm"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button 
                  type="button" 
                  onClick={() => setShowSoilModal(false)}
                  className="px-4 py-2 border rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={soilLoading}
                  className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl text-sm font-semibold shadow cursor-pointer flex items-center gap-1.5"
                >
                  {soilLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : "Add Field"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}