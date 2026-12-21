import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { Cloud, Sun, Droplets, Wind, Search, AlertCircle, Thermometer, Compass, Sunrise, Sunset, ShieldAlert } from "lucide-react";

export default function WeatherForecast() {
  const { userData } = useAuth();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchCity, setSearchCity] = useState("");
  const [city, setCity] = useState("");

  const API_KEY = "ef331e5c5cd2eb9c2359c443f0b54cc0"; 

  const fetchWeatherByCoords = async (lat, lon) => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
      );
      setWeather(response.data);
      setCity(response.data.name);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch weather data for your coordinates.");
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCity = async (cityName) => {
    if (!cityName) return;
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?q=${cityName}&appid=${API_KEY}&units=metric`
      );
      setWeather(response.data);
      setCity(response.data.name);
    } catch (err) {
      console.error(err);
      setError(`Could not find weather data for "${cityName}". Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userData?.location) {
      fetchWeatherByCity(userData.location);
    } else if ("geolocation" in navigator) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await fetchWeatherByCoords(latitude, longitude);
        },
        (err) => {
          console.warn("Location permission denied. Defaulting to New Delhi.", err);
          fetchWeatherByCity("New Delhi");
        }
      );
    } else {
      fetchWeatherByCity("New Delhi");
    }
  }, [userData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchCity.trim()) {
      fetchWeatherByCity(searchCity.trim());
      setSearchCity("");
    }
  };

  const getWeatherIcon = (description) => {
    if (!description) return "🌤️";
    const desc = description.toLowerCase();
    if (desc.includes("rain") || desc.includes("drizzle")) return "🌧️";
    if (desc.includes("thunderstorm")) return "⛈️";
    if (desc.includes("snow")) return "❄️";
    if (desc.includes("mist") || desc.includes("fog")) return "🌫️";
    if (desc.includes("clear") || desc.includes("sunny")) return "☀️";
    if (desc.includes("cloud")) return "☁️";
    return "🌤️";
  };

  const getCropRecommendation = () => {
    if (!weather) return null;
    const temp = weather.main.temp;
    const humidity = weather.main.humidity;
    const condition = weather.weather[0].main.toLowerCase();
    
    if (temp > 35) {
      return {
        text: "Extreme Heat Warning. Evaporative cooling and extra irrigation required for sugarcane and leaf crops to prevent thermal stress.",
        type: "danger"
      };
    }
    if (temp < 12) {
      return {
        text: "Cold conditions detected. Growth rates may slow down. Avoid pruning sugarcanes until temperatures increase.",
        type: "warning"
      };
    }
    if (humidity > 80 && (condition.includes("rain") || condition.includes("cloud"))) {
      return {
        text: "Fungal infection risk is high due to moisture saturation. Monitor leaf surfaces closely for signs of Rust or Red Rot.",
        type: "warning"
      };
    }
    if (temp > 22 && temp < 32 && condition.includes("clear")) {
      return {
        text: "Optimal photosynthesis conditions. Ideal day for fertilization application and field maintenance activities.",
        type: "success"
      };
    }
    return {
      text: "Normal weather conditions. Standard crop cycles and maintenance routines are recommended.",
      type: "success"
    };
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const cropInsight = getCropRecommendation();

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Search bar & geo description */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Weather Intelligence</h1>
            <p className="text-gray-500 text-sm">Real-time local forecasting and crop recommendations</p>
          </div>
          
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
            <input
              type="text"
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              placeholder="Search other city / farm..."
              className="w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
            />
            <button 
              type="submit"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-green-700 transition cursor-pointer"
            >
              <Search size={18} />
            </button>
          </form>
        </div>

        {/* Loading card */}
        {loading && (
          <div className="bg-white p-12 rounded-2xl shadow-lg border border-green-50 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-green-700 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-gray-500 text-sm">Querying meteorological endpoints...</p>
          </div>
        )}

        {/* Error Notification */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-center gap-2 text-sm">
            <AlertCircle size={18} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Main weather dashboard */}
        {weather && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            
            {/* Main Temperature & Location */}
            <div className="md:col-span-1 bg-gradient-to-br from-green-800 to-green-950 text-white rounded-2xl p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full filter blur-xl pointer-events-none"></div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-xl tracking-wide">{city}</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-white/10 rounded-full border border-white/20">
                    {weather.sys.country}
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-5xl">{getWeatherIcon(weather.weather[0].description)}</span>
                  <div className="min-w-0">
                    <p className="text-3xl font-black">{Math.round(weather.main.temp)}°C</p>
                    <p className="text-xs text-green-200/80 capitalize truncate">{weather.weather[0].description}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 border-t border-white/10 pt-4 flex justify-between items-center text-xs text-green-200/60">
                <span>Feels like: {Math.round(weather.main.feels_like)}°C</span>
                <span>Max: {Math.round(weather.main.temp_max)}°C</span>
              </div>
            </div>

            {/* Weather Specific Metrics */}
            <div className="md:col-span-2 bg-white rounded-2xl p-6 shadow-lg border border-green-100/60 grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50/50 rounded-xl border border-gray-100 flex items-center gap-3">
                <div className="bg-red-50 text-red-600 p-2 rounded-xl">
                  <Thermometer size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase">Humidity</p>
                  <p className="font-extrabold text-lg text-gray-800">{weather.main.humidity}%</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50/50 rounded-xl border border-gray-100 flex items-center gap-3">
                <div className="bg-blue-50 text-blue-600 p-2 rounded-xl">
                  <Wind size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase">Wind Speed</p>
                  <p className="font-extrabold text-lg text-gray-800">{weather.wind.speed} m/s</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50/50 rounded-xl border border-gray-100 flex items-center gap-3">
                <div className="bg-green-50 text-green-600 p-2 rounded-xl">
                  <Compass size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase">Pressure</p>
                  <p className="font-extrabold text-lg text-gray-800">{weather.main.pressure} hPa</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50/50 rounded-xl border border-gray-100 flex items-center gap-3">
                <div className="bg-orange-50 text-orange-600 p-2 rounded-xl">
                  <Sunrise size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase">Sun Cycles</p>
                  <p className="font-extrabold text-xs text-gray-800 flex flex-col">
                    <span>Rise: {formatTime(weather.sys.sunrise)}</span>
                    <span>Set: {formatTime(weather.sys.sunset)}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Crop Recommendations Card */}
            {cropInsight && (
              <div className="md:col-span-3 bg-white p-6 rounded-2xl shadow-md border border-green-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex gap-3">
                  <div className={`p-2.5 rounded-xl shrink-0 h-fit ${
                    cropInsight.type === "danger" ? "bg-red-50 text-red-600" :
                    cropInsight.type === "warning" ? "bg-amber-50 text-amber-600" :
                    "bg-green-50 text-green-700"
                  }`}>
                    {cropInsight.type === "danger" ? <ShieldAlert size={20} /> : <Cloud size={20} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">Agricultural Insight</h3>
                    <p className="text-gray-600 text-sm mt-0.5 leading-relaxed">{cropInsight.text}</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}