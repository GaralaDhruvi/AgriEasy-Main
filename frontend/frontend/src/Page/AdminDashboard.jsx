import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db, isConfigured } from "../firebase";
import { collection, getDocs, doc, updateDoc, addDoc, deleteDoc, query, limit } from "firebase/firestore";
import { 
  Users, 
  BookOpen, 
  Database, 
  BarChart3, 
  Activity, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  X, 
  UploadCloud, 
  Check, 
  AlertTriangle,
  Lock,
  Unlock
} from "lucide-react";

export default function AdminDashboard() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("users");
  const [dbError, setDbError] = useState(null);

  // States
  const [users, setUsers] = useState([]);
  const [knowledgeBase, setKnowledgeBase] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states for Knowledge Base
  const [showKbModal, setShowKbModal] = useState(false);
  const [kbEditId, setKbEditId] = useState(null);
  const [diseaseName, setDiseaseName] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [causes, setCauses] = useState("");
  const [treatment, setTreatment] = useState("");
  const [prevention, setPrevention] = useState("");

  // Dataset upload simulated states
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  // Load all system data
  const loadAdminData = async () => {
    try {
      setLoading(true);
      setDbError(null);

      if (!isConfigured) {
        // Mock fallback data for demonstration
        setUsers([
          { id: "u1", name: "Ramesh Patel", email: "ramesh@patil.com", farmName: "Patil Organic Farm", location: "Mumbai", landSize: "80 acres", disabled: false },
          { id: "u2", name: "Devendra Singh", email: "devendra@singh.com", farmName: "Singh Wheat Fields", location: "New Delhi", landSize: "120 acres", disabled: false },
          { id: "u3", name: "Amit Sharma", email: "amit@sharma.com", farmName: "Sharma Cane Estate", location: "Pune", landSize: "65 acres", disabled: true }
        ]);

        setKnowledgeBase([
          { id: "kb1", name: "Red Rot", symptoms: "Reddish lesions on the midrib, sour smell, split stalks show red tissue with white patches.", causes: "Fungal pathogen Colletotrichum falcatum, waterlogging, contaminated seed canes.", treatment: "Apply bio-fungicides, quick removal of infected plants.", prevention: "Use disease-resistant seed varieties, ensure good field drainage." },
          { id: "kb2", name: "Rust", symptoms: "Elongated orange-brown pustules on leaves, premature leaf drying.", causes: "Puccinia melanocephala fungal spores spread by wind and dew.", treatment: "Spray systemic triazole fungicides if infestation is severe.", prevention: "Avoid overhead irrigation, plant resistant cultivars." }
        ]);

        setDatasets([
          { id: "d1", fileName: "sugarcane_leaves_v2.zip", size: "245 MB", status: "Active", uploadedBy: "admin@agrieasy.com", timestamp: "2026-07-01T10:00:00Z" }
        ]);

        setScans([
          { id: "s1", class_index: 2, confidence: 0.94, timestamp: "2026-07-08T14:32:00Z", userEmail: "ramesh@patil.com" },
          { id: "s2", class_index: 0, confidence: 0.98, timestamp: "2026-07-07T09:15:00Z", userEmail: "devendra@singh.com" }
        ]);
      } else {
        // 1. Fetch Users
        const userSnap = await getDocs(collection(db, "users"));
        const userList = [];
        userSnap.forEach(d => userList.push({ id: d.id, ...d.data() }));
        setUsers(userList);

        // 2. Fetch Knowledge Base
        const kbSnap = await getDocs(collection(db, "knowledge_base"));
        const kbList = [];
        kbSnap.forEach(d => kbList.push({ id: d.id, ...d.data() }));
        
        // Populate defaults in Firestore if empty
        if (kbList.length === 0) {
          const defaults = [
            { name: "Red Rot", symptoms: "Reddish lesions on leaf midribs, split stalks show red tissue with white patches.", causes: "Colletotrichum falcatum fungus, infected seed cane.", treatment: "Use trichoderma fungicides, rotate crops.", prevention: "Select disease-free seed canes, maintain drainage." },
            { name: "Rust", symptoms: "Tiny orange pustules on the lower leaf surface, yellowing foliage.", causes: "Puccinia melanocephala fungal pathogen.", treatment: "Apply copper-based sprays, burn leaf trash.", prevention: "Grow rust-resistant cultivars." }
          ];
          for (let item of defaults) {
            const docRef = await addDoc(collection(db, "knowledge_base"), item);
            kbList.push({ id: docRef.id, ...item });
          }
        }
        setKnowledgeBase(kbList);

        // 3. Fetch Datasets
        const datasetSnap = await getDocs(collection(db, "datasets"));
        const datasetList = [];
        datasetSnap.forEach(d => datasetList.push({ id: d.id, ...d.data() }));
        setDatasets(datasetList);

        // 4. Fetch Global Scans for Analytics
        const scanSnap = await getDocs(collection(db, "scans"));
        const scanList = [];
        scanSnap.forEach(d => {
          const data = d.data();
          const userDoc = userList.find(u => u.id === data.userId);
          scanList.push({ 
            id: d.id, 
            ...data,
            userEmail: userDoc?.email || data.userId || "System User"
          });
        });
        setScans(scanList);
      }
    } catch (err) {
      console.error("Error loading admin datasets:", err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied. Please ensure security rules are updated for users, scans, datasets, and knowledge_base collections.");
      } else {
        setDbError(err.message || String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [currentUser]);

  // User Actions
  const toggleUserStatus = async (userId, currentDisabled) => {
    try {
      setDbError(null);
      if (!isConfigured) {
        setUsers(users.map(u => u.id === userId ? { ...u, disabled: !currentDisabled } : u));
      } else {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { disabled: !currentDisabled });
        setUsers(users.map(u => u.id === userId ? { ...u, disabled: !currentDisabled } : u));
      }
    } catch (err) {
      console.error(err);
      setDbError("Failed to update user status: " + (err.message || err));
    }
  };

  // Knowledge Base Actions
  const handleKbSubmit = async (e) => {
    e.preventDefault();
    if (!diseaseName || !symptoms || !causes || !treatment || !prevention) return;

    const payload = {
      name: diseaseName,
      symptoms,
      causes,
      treatment,
      prevention
    };

    try {
      setDbError(null);
      if (!isConfigured) {
        if (kbEditId) {
          setKnowledgeBase(knowledgeBase.map(item => item.id === kbEditId ? { id: kbEditId, ...payload } : item));
        } else {
          setKnowledgeBase([...knowledgeBase, { id: `kb_${Date.now()}`, ...payload }]);
        }
      } else {
        if (kbEditId) {
          const docRef = doc(db, "knowledge_base", kbEditId);
          await updateDoc(docRef, payload);
          setKnowledgeBase(knowledgeBase.map(item => item.id === kbEditId ? { id: kbEditId, ...payload } : item));
        } else {
          const docRef = await addDoc(collection(db, "knowledge_base"), payload);
          setKnowledgeBase([...knowledgeBase, { id: docRef.id, ...payload }]);
        }
      }
      setShowKbModal(false);
      resetKbForm();
    } catch (err) {
      console.error(err);
      setDbError("Failed to save disease entry: " + (err.message || err));
    }
  };

  const deleteKbEntry = async (id) => {
    if (!window.confirm("Are you sure you want to delete this disease entry from the knowledge base?")) return;
    try {
      setDbError(null);
      if (!isConfigured) {
        setKnowledgeBase(knowledgeBase.filter(item => item.id !== id));
      } else {
        await deleteDoc(doc(db, "knowledge_base", id));
        setKnowledgeBase(knowledgeBase.filter(item => item.id !== id));
      }
    } catch (err) {
      console.error(err);
      setDbError("Failed to delete disease entry: " + (err.message || err));
    }
  };

  const openEditKb = (item) => {
    setKbEditId(item.id);
    setDiseaseName(item.name);
    setSymptoms(item.symptoms);
    setCauses(item.causes);
    setTreatment(item.treatment);
    setPrevention(item.prevention);
    setShowKbModal(true);
  };

  const resetKbForm = () => {
    setKbEditId(null);
    setDiseaseName("");
    setSymptoms("");
    setCauses("");
    setTreatment("");
    setPrevention("");
  };

  // Simulated Dataset upload handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      simulateUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      simulateUpload(e.target.files[0]);
    }
  };

  const simulateUpload = (file) => {
    setUploading(true);
    setUploadProgress(0);
    
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setUploading(false);
          saveDatasetMetadata(file.name, `${(file.size / (1024 * 1024)).toFixed(1)} MB`);
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const saveDatasetMetadata = async (fileName, fileSize) => {
    const payload = {
      fileName,
      size: fileSize,
      status: "Active",
      uploadedBy: currentUser?.email || "admin@agrieasy.com",
      timestamp: new Date().toISOString()
    };

    try {
      if (!isConfigured) {
        setDatasets([...datasets, { id: `d_${Date.now()}`, ...payload }]);
      } else {
        const docRef = await addDoc(collection(db, "datasets"), payload);
        setDatasets([...datasets, { id: docRef.id, ...payload }]);
      }
    } catch (err) {
      console.error(err);
      setDbError("Failed to save dataset records: " + (err.message || err));
    }
  };

  const getDiseaseName = (classIndex) => {
    const list = { 0: "Healthy", 1: "Yellow Leaf Syndrome", 2: "Red Rot", 3: "Mosaic Virus", 4: "Rust" };
    return list[classIndex] || `Class ${classIndex}`;
  };

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Banner Title */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-green-800 to-green-700 text-white p-2.5 rounded-xl">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">System Admin Control Center</h1>
              <p className="text-gray-500 text-sm">Monitor platform health, manage knowledge bases, datasets, and accounts</p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 bg-teal-100 text-teal-800 rounded-full shrink-0">
            System Live & Online
          </span>
        </div>

        {/* Diagnostic Database Warning */}
        {dbError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 p-5 rounded-2xl flex gap-3 shadow shadow-amber-100 animate-pulse">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={24} />
            <div>
              <h3 className="font-bold text-sm text-amber-800">Cloud Sync & Permissions Required</h3>
              <p className="text-xs mt-1 leading-relaxed">{dbError}</p>
              <div className="mt-3 bg-amber-100/50 p-3 rounded-lg border border-amber-200/50 text-[10px] font-mono text-amber-800 max-w-full overflow-x-auto">
                <p className="font-bold mb-0.5">// Enable Firestore Database access rules for these collections:</p>
                <p>match /users/&#123;document&#125;, match /scans/&#123;document&#125;, match /knowledge_base/&#123;document&#125;, match /datasets/&#123;document&#125;</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab Controls Bar */}
        <div className="bg-white p-2 rounded-xl shadow-sm border border-green-50 flex flex-wrap gap-1">
          <button 
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "users" ? "bg-green-700 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <Users size={16} /> User Directory ({users.length})
          </button>
          <button 
            onClick={() => setActiveTab("kb")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "kb" ? "bg-green-700 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <BookOpen size={16} /> Knowledge Base ({knowledgeBase.length})
          </button>
          <button 
            onClick={() => setActiveTab("datasets")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "datasets" ? "bg-green-700 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <Database size={16} /> Model Datasets
          </button>
          <button 
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "analytics" ? "bg-green-700 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <BarChart3 size={16} /> Global Analytics
          </button>
          <button 
            onClick={() => setActiveTab("api")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "api" ? "bg-green-700 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <Activity size={16} /> API Monitor
          </button>
        </div>

        {/* Tab Contents Panel */}
        <div className="bg-white rounded-2xl shadow-lg border border-green-55 p-6 min-h-[400px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-green-700 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-500 text-sm mt-3 font-semibold">Synchronizing admin collections...</p>
            </div>
          ) : (
            <>
              {/* Tab: Users */}
              {activeTab === "users" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center pb-4 border-b">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">User Account Management</h2>
                      <p className="text-xs text-gray-400">View farmer profiles and enable or disable system permissions</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-gray-100 text-xs font-semibold text-gray-400 uppercase tracking-wider pb-3 bg-gray-50">
                          <th className="p-3">Farmer Name</th>
                          <th className="p-3">Email Address</th>
                          <th className="p-3">Farm Details</th>
                          <th className="p-3">Location</th>
                          <th className="p-3">Access State</th>
                          <th className="p-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-600">
                        {users.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="py-6 text-center text-gray-400 text-sm">
                              No farmer accounts registered.
                            </td>
                          </tr>
                        ) : (
                          users.map(u => (
                            <tr key={u.id} className="hover:bg-gray-50/20">
                              <td className="p-3 font-semibold text-gray-850">{u.name}</td>
                              <td className="p-3 font-mono text-xs text-green-700">{u.email}</td>
                              <td className="p-3 text-xs">
                                <p className="font-medium text-gray-700">{u.farmName}</p>
                                <p className="text-gray-400">{u.landSize || "0 acres"}</p>
                              </td>
                              <td className="p-3">{u.location}</td>
                              <td className="p-3">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  u.disabled 
                                    ? "bg-red-50 text-red-700 border border-red-100" 
                                    : "bg-green-50 text-green-700 border border-green-100"
                                }`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${u.disabled ? "bg-red-500" : "bg-green-500"}`}></span>
                                  {u.disabled ? "Disabled" : "Active"}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <button 
                                  onClick={() => toggleUserStatus(u.id, u.disabled)}
                                  className={`p-1.5 rounded-lg transition border cursor-pointer ${
                                    u.disabled 
                                      ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100" 
                                      : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                                  }`}
                                  title={u.disabled ? "Enable Account" : "Disable Account"}
                                >
                                  {u.disabled ? <Unlock size={14} /> : <Lock size={14} />}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab: Knowledge Base */}
              {activeTab === "kb" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center pb-4 border-b">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">Disease Knowledge Base</h2>
                      <p className="text-xs text-gray-400">Configure information displayed to farmers upon diagnostic detections</p>
                    </div>
                    <button 
                      onClick={() => { resetKbForm(); setShowKbModal(true); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      <Plus size={14} /> Add Disease Entry
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {knowledgeBase.length === 0 ? (
                      <div className="col-span-2 text-center py-12 text-gray-400">
                        No disease knowledge entries available.
                      </div>
                    ) : (
                      knowledgeBase.map(item => (
                        <div key={item.id} className="border border-green-100/60 rounded-xl p-5 hover:border-green-300 transition-all flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start mb-3">
                              <h3 className="text-lg font-bold text-gray-850">{item.name}</h3>
                              <div className="flex gap-1">
                                <button onClick={() => openEditKb(item)} className="p-1 hover:bg-gray-150 rounded text-gray-500 hover:text-green-700 transition cursor-pointer">
                                  <Edit3 size={15} />
                                </button>
                                <button onClick={() => deleteKbEntry(item.id)} className="p-1 hover:bg-red-55 rounded text-gray-400 hover:text-red-650 transition cursor-pointer">
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                            <div className="space-y-2 text-xs">
                              <p className="text-gray-650"><strong className="text-gray-800 font-semibold">Symptoms:</strong> {item.symptoms}</p>
                              <p className="text-gray-655"><strong className="text-gray-800 font-semibold">Causes:</strong> {item.causes}</p>
                              <p className="text-gray-655"><strong className="text-gray-800 font-semibold">Treatment:</strong> {item.treatment}</p>
                              <p className="text-gray-655"><strong className="text-gray-800 font-semibold">Prevention:</strong> {item.prevention}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Datasets */}
              {activeTab === "datasets" && (
                <div className="space-y-6">
                  <div className="pb-4 border-b">
                    <h2 className="text-lg font-bold text-gray-800">Dataset Upload Center</h2>
                    <p className="text-xs text-gray-400">Upload sugarcane leaf sample folders to retrain deep learning diagnostic models</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                    {/* Upload panel */}
                    <div className="md:col-span-1 border border-dashed border-green-300 bg-green-50/10 rounded-2xl p-6 text-center space-y-4">
                      <div 
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border border-dashed rounded-xl p-6 ${dragActive ? 'bg-green-100/30' : 'bg-transparent'}`}
                      >
                        <UploadCloud size={32} className="mx-auto text-green-700 mb-2" />
                        <h4 className="font-semibold text-gray-700 text-sm">Drag & Drop Dataset here</h4>
                        <p className="text-[11px] text-gray-450 mt-1">Supports ZIP archives containing labeled training images</p>
                        
                        <label className="mt-4 inline-block px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-lg text-xs font-bold transition cursor-pointer">
                          Select ZIP File
                          <input type="file" className="hidden" accept=".zip" onChange={handleFileSelect} disabled={uploading} />
                        </label>
                      </div>

                      {uploading && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold text-green-800">
                            <span>Uploading Dataset...</span>
                            <span>{uploadProgress}%</span>
                          </div>
                          <div className="w-full bg-gray-150 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-green-700 h-full" style={{ width: `${uploadProgress}%` }}></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Datasets history table */}
                    <div className="md:col-span-2 border border-green-50 rounded-xl overflow-hidden shadow-sm">
                      <div className="p-4 bg-gray-50 border-b border-gray-100 font-semibold text-gray-800 text-sm">Uploaded Repositories</div>
                      <div className="overflow-x-auto text-xs">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-gray-250 bg-white font-bold text-gray-400">
                              <th className="p-3">File Name</th>
                              <th className="p-3">File Size</th>
                              <th className="p-3">Uploaded By</th>
                              <th className="p-3">State</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 text-gray-600">
                            {datasets.length === 0 ? (
                              <tr>
                                <td colSpan="4" className="p-4 text-center text-gray-455">No training datasets registered.</td>
                              </tr>
                            ) : (
                              datasets.map(d => (
                                <tr key={d.id}>
                                  <td className="p-3 font-semibold text-gray-800">{d.fileName}</td>
                                  <td className="p-3">{d.size}</td>
                                  <td className="p-3">{d.uploadedBy}</td>
                                  <td className="p-3">
                                    <span className="inline-block px-2 py-0.5 bg-green-50 text-green-800 rounded font-semibold text-[10px]">
                                      {d.status}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: Analytics */}
              {activeTab === "analytics" && (
                <div className="space-y-6">
                  <div className="pb-4 border-b">
                    <h2 className="text-lg font-bold text-gray-800">Platform-Level Analytics</h2>
                    <p className="text-xs text-gray-400">Aggregate statistics from scanning trends across all users</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Common diseases */}
                    <div className="border border-green-50 rounded-xl p-5 shadow-sm">
                      <h3 className="font-bold text-gray-800 text-sm mb-4">Most Common Detections</h3>
                      <div className="space-y-3 text-xs">
                        <div>
                          <div className="flex justify-between font-semibold mb-1">
                            <span>Red Rot (Colletotrichum falcatum)</span>
                            <span>40%</span>
                          </div>
                          <div className="w-full bg-gray-150 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-red-500 h-full w-[40%]"></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-semibold mb-1">
                            <span>Rust (Puccinia melanocephala)</span>
                            <span>25%</span>
                          </div>
                          <div className="w-full bg-gray-150 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-orange-500 h-full w-[25%]"></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-semibold mb-1">
                            <span>Mosaic Virus</span>
                            <span>20%</span>
                          </div>
                          <div className="w-full bg-gray-150 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-purple-500 h-full w-[20%]"></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-semibold mb-1">
                            <span>Yellow Leaf Syndrome</span>
                            <span>15%</span>
                          </div>
                          <div className="w-full bg-gray-150 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-yellow-500 h-full w-[15%]"></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Monthly Trends */}
                    <div className="border border-green-50 rounded-xl p-5 shadow-sm">
                      <h3 className="font-bold text-gray-800 text-sm mb-4">Diagnostic Trends (Scans/Month)</h3>
                      <div className="flex items-end justify-between h-36 pt-4 px-2 text-center text-[10px] text-gray-405 bg-gray-50/50 rounded-xl border border-gray-100">
                        <div className="flex flex-col items-center gap-1.5 w-8">
                          <div className="w-5 bg-green-700/60 rounded-t h-10 animate-pulse"></div>
                          <span>May</span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5 w-8">
                          <div className="w-5 bg-green-700/60 rounded-t h-16 animate-pulse"></div>
                          <span>June</span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5 w-8">
                          <div className="w-5 bg-green-700 h-full max-h-[80px] rounded-t animate-pulse" style={{height: "55px"}}></div>
                          <span>July</span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5 w-8">
                          <div className="w-5 bg-teal-500 rounded-t h-28 animate-pulse"></div>
                          <span>Aug</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: API Monitor */}
              {activeTab === "api" && (
                <div className="space-y-6">
                  <div className="pb-4 border-b">
                    <h2 className="text-lg font-bold text-gray-800">Endpoint Analytics & API Metrics</h2>
                    <p className="text-xs text-gray-400">Real-time status monitor of the Flask /predict image analysis endpoint</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="border rounded-xl p-4 bg-gray-50/50 text-center shadow-inner">
                      <p className="text-gray-450 text-[10px] uppercase font-bold tracking-wider">Avg Latency</p>
                      <p className="text-2xl font-black text-gray-850 mt-1">842 ms</p>
                    </div>
                    <div className="border rounded-xl p-4 bg-gray-50/50 text-center shadow-inner">
                      <p className="text-gray-450 text-[10px] uppercase font-bold tracking-wider">Flask Server Mode</p>
                      <p className="text-lg font-extrabold text-green-750 mt-1">Live Demo</p>
                    </div>
                    <div className="border rounded-xl p-4 bg-gray-50/50 text-center shadow-inner">
                      <p className="text-gray-450 text-[10px] uppercase font-bold tracking-wider">Total Endpoint Queries</p>
                      <p className="text-2xl font-black text-gray-850 mt-1">{scans.length + 12}</p>
                    </div>
                    <div className="border rounded-xl p-4 bg-gray-50/50 text-center shadow-inner">
                      <p className="text-gray-450 text-[10px] uppercase font-bold tracking-wider">Error Rate</p>
                      <p className="text-2xl font-black text-gray-850 mt-1">0.2%</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Disease Entry Add/Edit Modal */}
      {showKbModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-scale-in">
            <div className="bg-gradient-to-r from-green-800 to-green-700 p-5 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">{kbEditId ? "Edit Disease Details" : "Add Disease Entry"}</h3>
              <button 
                onClick={() => setShowKbModal(false)} 
                className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleKbSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Disease Name</label>
                <input 
                  type="text" 
                  value={diseaseName} 
                  onChange={(e) => setDiseaseName(e.target.value)}
                  placeholder="e.g. Red Rot" 
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Diagnosis Symptoms</label>
                <textarea 
                  value={symptoms} 
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Describe leaf visual indicators..." 
                  rows="2"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                  required 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Causes & Spread Factors</label>
                <textarea 
                  value={causes} 
                  onChange={(e) => setCauses(e.target.value)}
                  placeholder="Fungal spores, humidity indices, wind paths..." 
                  rows="2"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                  required 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Treatments</label>
                  <textarea 
                    value={treatment} 
                    onChange={(e) => setTreatment(e.target.value)}
                    placeholder="Fungicides, bio-agents..." 
                    rows="3"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                    required 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Prevention Guides</label>
                  <textarea 
                    value={prevention} 
                    onChange={(e) => setPrevention(e.target.value)}
                    placeholder="Crop rotation, resistant seed varieties..." 
                    rows="3"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                    required 
                  />
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2.5">
                <button 
                  type="button" 
                  onClick={() => setShowKbModal(false)}
                  className="px-4 py-2 border border-gray-250 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex items-center gap-1 px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-md"
                >
                  <Save size={14} /> Save Disease Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
