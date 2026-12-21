import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db, isConfigured } from "../firebase";
import { collection, getDocs, query, where, deleteDoc, doc } from "firebase/firestore";
import { History, Search, Trash2, Calendar, FileText, X, AlertTriangle, ShieldCheck, Download } from "lucide-react";

export default function PreviousScans() {
  const { currentUser, userData } = useAuth();
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterDisease, setFilterDisease] = useState("all");
  const [selectedScan, setSelectedScan] = useState(null);

  const diseaseNames = {
    0: "Healthy",
    1: "Yellow Leaf Syndrome",
    2: "Red Rot",
    3: "Mosaic Virus",
    4: "Rust"
  };

  const loadScans = async () => {
    try {
      setLoading(true);
      if (!isConfigured) {
        // Load mock scans from localStorage
        const mockScans = JSON.parse(localStorage.getItem(`scans_${currentUser.uid}`)) || [
          {
            id: "scan1",
            class_index: 2,
            confidence: 0.942,
            preview: "",
            timestamp: "2026-07-01T14:32:00Z",
            fileName: "leaf_sample_01.jpg"
          },
          {
            id: "scan2",
            class_index: 0,
            confidence: 0.987,
            preview: "",
            timestamp: "2026-06-28T09:15:00Z",
            fileName: "healthy_sugarcane_2.png"
          },
          {
            id: "scan3",
            class_index: 4,
            confidence: 0.815,
            preview: "",
            timestamp: "2026-06-25T11:45:00Z",
            fileName: "rusty_spot.jpg"
          }
        ];
        setScans(mockScans);
      } else {
        setDbError(null);
        const q = userData?.role === "admin"
          ? query(collection(db, "scans"))
          : query(collection(db, "scans"), where("userId", "==", currentUser.uid));
        const querySnapshot = await getDocs(q);
        const fetched = [];
        querySnapshot.forEach((doc) => {
          fetched.push({ id: doc.id, ...doc.data() });
        });
        // Sort by timestamp descending
        fetched.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setScans(fetched);
      }
    } catch (err) {
      console.error("Error fetching scans:", err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to retrieve the 'scans' collection. Please check your Firestore security rules in the Firebase console.");
      } else {
        setDbError(`Failed to load history: ${err.message || err}`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScans();
  }, [currentUser]);

  const handleDelete = async (id, e) => {
    e.stopPropagation(); // Stop from opening the modal
    if (!window.confirm("Are you sure you want to delete this scan from your history?")) return;

    try {
      if (!isConfigured) {
        const updated = scans.filter(item => item.id !== id);
        localStorage.setItem(`scans_${currentUser.uid}`, JSON.stringify(updated));
        setScans(updated);
      } else {
        await deleteDoc(doc(db, "scans", id));
        setScans(scans.filter(item => item.id !== id));
      }
      if (selectedScan?.id === id) {
        setSelectedScan(null);
      }
    } catch (err) {
      console.error("Failed to delete scan:", err);
    }
  };

  const getDiseaseInfo = (classIndex) => {
    switch (classIndex) {
      case 0:
        return {
          desc: "This leaf appears to be healthy with no visible signs of disease. Continue with standard care practices.",
          actions: ["Continue regular monitoring and maintenance", "Maintain proper irrigation and fertilization schedules"]
        };
      case 1:
        return {
          desc: "Yellow Leaf Syndrome in sugarcane is characterized by yellowing of the midrib on the lower surface of mature leaves. It is often caused by sugarcane yellow leaf virus (SCYLV).",
          actions: ["Use virus-free planting material", "Control aphid populations that transmit the virus", "Rogue out infected seed cane plots"]
        };
      case 2:
        return {
          desc: "Red Rot is a fungal disease caused by Colletotrichum falcatum. It displays red lesions on the midrib and internal stalk reddening with white patches.",
          actions: ["Uproot and burn diseased plants immediately", "Practice crop rotation for at least 2-3 years", "Apply fungicides recommended by local experts", "Use resistant cane varieties"]
        };
      case 3:
        return {
          desc: "Mosaic Virus is characterized by contrasting green and white patterns on leaves, causing stunted growth and chlorotic stripes.",
          actions: ["Plant resistant sugarcane cultivars", "Rogue out affected plants early in the season", "Avoid planting next to maize or sorghum fields"]
        };
      case 4:
        return {
          desc: "Sugarcane Rust is a fungal disease causing elongated orange-brown pustules on both leaf surfaces, leading to premature leaf death.",
          actions: ["Apply preventive copper-based fungicides if humidity is high", "Promote good field drainage", "Harvest early in affected plots to avoid severe damage"]
        };
      default:
        return { desc: "No description available.", actions: [] };
    }
  };

  const filteredScans = scans.filter((scan) => {
    const diseaseName = diseaseNames[scan.class_index] || "";
    const matchesSearch = 
      diseaseName.toLowerCase().includes(search.toLowerCase()) || 
      (scan.fileName && scan.fileName.toLowerCase().includes(search.toLowerCase()));
    
    if (filterDisease === "all") return matchesSearch;
    return matchesSearch && scan.class_index.toString() === filterDisease;
  });

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-green-700 text-white p-2.5 rounded-xl shadow-md">
              <History size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Scan History</h1>
              <p className="text-gray-500 text-sm">Review your past sugarcane leaf disease diagnoses</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-green-100 text-green-800 rounded-full h-fit w-fit">
            {scans.length} Scans Performed
          </span>
        </div>

        {dbError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 p-5 rounded-2xl flex gap-3 shadow-md animate-pulse">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={24} />
            <div>
              <h3 className="font-bold text-sm text-amber-800">Cloud Sync & Permissions Warning</h3>
              <p className="text-xs mt-1 leading-relaxed">{dbError}</p>
              <div className="mt-3 bg-amber-100/50 p-3 rounded-lg border border-amber-200/50 text-[11px] font-mono text-amber-800">
                <p className="font-bold mb-1">// Add this rule in your Firestore Database Rules panel:</p>
                <p>match /scans/&#123;document&#125; &#123;</p>
                <p>&nbsp;&nbsp;allow read, write: if request.auth != null;</p>
                <p>&#125;</p>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search Bar */}
        <div className="bg-white p-4 rounded-xl shadow-md border border-green-50 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
              <Search size={18} />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by filename or disease..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <span className="text-sm text-gray-500 font-medium shrink-0">Filter by:</span>
            <select
              value={filterDisease}
              onChange={(e) => setFilterDisease(e.target.value)}
              className="w-full sm:w-48 px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm bg-white"
            >
              <option value="all">All Diagnoses</option>
              <option value="0">Healthy</option>
              <option value="1">Yellow Leaf Syndrome</option>
              <option value="2">Red Rot</option>
              <option value="3">Mosaic Virus</option>
              <option value="4">Rust</option>
            </select>
          </div>
        </div>

        {/* List of Scans */}
        {loading ? (
          <div className="bg-white p-12 rounded-2xl shadow-lg border border-green-50 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-green-700 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-gray-500 text-sm">Fetching scans from database...</p>
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-lg border border-dashed border-gray-200 text-center">
            <AlertTriangle className="mx-auto text-gray-300 mb-2" size={44} />
            <h3 className="font-semibold text-gray-700">No scans found</h3>
            <p className="text-gray-400 text-sm mt-1">Try broadening your search or perform a new scan on the Predictor page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredScans.map((scan) => {
              const info = getDiseaseInfo(scan.class_index);
              const isHealthy = scan.class_index === 0;
              return (
                <div 
                  key={scan.id} 
                  onClick={() => setSelectedScan(scan)}
                  className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-green-200 transition duration-300 cursor-pointer flex flex-col justify-between relative overflow-hidden`}
                >
                  {/* Banner Indicator */}
                  <div className={`absolute top-0 left-0 w-full h-1.5 ${
                    isHealthy ? "bg-green-500" : "bg-red-500"
                  }`}></div>

                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                          isHealthy ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}>
                          {isHealthy ? <ShieldCheck size={12} className="mr-1" /> : <AlertTriangle size={12} className="mr-1" />}
                          {diseaseNames[scan.class_index]}
                        </span>
                        <h3 className="font-bold text-gray-800 truncate max-w-[200px]" title={scan.fileName || "Scanned Leaf"}>
                          {scan.fileName || "scannned_leaf.jpg"}
                        </h3>
                        {userData?.role === "admin" && (
                          <p className="text-[10px] font-semibold text-green-700 truncate max-w-[200px] mt-0.5" title={scan.userEmail}>
                            Owner: {scan.userEmail || "System Test"}
                          </p>
                        )}
                      </div>
                      
                      <button 
                        onClick={(e) => handleDelete(scan.id, e)}
                        className="text-gray-400 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="flex justify-between items-center text-sm py-2 px-3 bg-gray-50 rounded-xl">
                      <span className="text-gray-500 font-medium">Confidence:</span>
                      <span className="font-semibold text-gray-800">{(scan.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-400 mt-6 pt-3 border-t border-gray-150">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      {new Date(scan.timestamp).toLocaleDateString()}
                    </span>
                    <span className="text-green-700 font-semibold group flex items-center gap-0.5 hover:underline">
                      View Report <FileText size={12} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detail Modal Dialog */}
        {selectedScan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-scale-in">
              <div className="bg-gradient-to-r from-green-800 to-green-700 p-5 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <FileText size={20} />
                  <h2 className="text-lg font-bold">Analysis Report</h2>
                </div>
                <button 
                  onClick={() => setSelectedScan(null)}
                  className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
                <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border">
                  {selectedScan.preview ? (
                    <img src={selectedScan.preview} alt="Leaf preview" className="w-16 h-16 object-cover rounded-lg" />
                  ) : (
                    <div className="w-16 h-16 bg-green-100/50 flex items-center justify-center rounded-lg text-2xl">🌾</div>
                  )}
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">{selectedScan.fileName || "scanned_leaf.jpg"}</h3>
                    <p className="text-xs text-gray-400">Date: {new Date(selectedScan.timestamp).toLocaleString()}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-green-50 border border-green-100">
                  <span className="text-xs font-semibold text-green-700 uppercase tracking-widest">Diagnosis</span>
                  <h4 className="text-2xl font-bold text-green-900 mt-1">{diseaseNames[selectedScan.class_index]}</h4>
                  <p className="text-sm text-green-800 font-medium mt-1">Confidence Score: {(selectedScan.confidence * 100).toFixed(2)}%</p>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-gray-700 text-sm">Description:</h4>
                  <p className="text-gray-600 text-sm leading-relaxed">{getDiseaseInfo(selectedScan.class_index).desc}</p>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-gray-700 text-sm">Recommended Care Actions:</h4>
                  <ul className="space-y-2">
                    {getDiseaseInfo(selectedScan.class_index).actions.map((act, index) => (
                      <li key={index} className="flex items-start text-sm text-gray-600">
                        <span className="text-green-500 mr-2 shrink-0">✓</span>
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-gray-50 p-4 border-t flex justify-end gap-3">
                <button 
                  onClick={() => setSelectedScan(null)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 bg-white border rounded-xl hover:bg-gray-100 transition cursor-pointer"
                >
                  Close
                </button>
                <button 
                  onClick={() => window.print()}
                  className="px-4 py-2 text-sm font-semibold text-white bg-green-700 hover:bg-green-800 rounded-xl transition flex items-center gap-1 cursor-pointer"
                >
                  <Download size={14} /> Print Report
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
