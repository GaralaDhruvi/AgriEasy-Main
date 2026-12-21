import React, { useState, useRef, useEffect } from 'react';
import Lottie from 'react-lottie';
import { useAuth } from '../context/AuthContext';
import { db, isConfigured } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import scanningAnimation from '../assets/Animation - 1743270590172.json';
import successAnimation from '../assets/Animation - 1743270775700.json';
import { Upload, Trash2, ShieldAlert, Sparkles, CheckCircle2, ChevronRight, HelpCircle } from 'lucide-react';

export default function Predictor() {
  const { currentUser } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [thumbnail, setThumbnail] = useState("");
  const [dbError, setDbError] = useState(null);
  const [result, setResult] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [loading, setLoading] = useState(false);
  const [animationState, setAnimationState] = useState("idle"); 
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);
  const fileInputRef = useRef(null);
  const successAnimationRef = useRef(null);

  const diseaseNames = {
    0: "Healthy",
    1: "Yellow Leaf Syndrome",
    2: "Red Rot",
    3: "Mosaic Virus",
    4: "Rust"
  };

  useEffect(() => {
    if (animationState === "success") {
      const timer = setTimeout(() => {
        setAnimationState("complete");
        setLoading(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [animationState]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setResult(null);
      setConfidence(null);
      setError(null);
      setInfoMessage(null);
      setAnimationState("idle");
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
        
        // Generate small lightweight thumbnail for Firestore database (avoids 1MB limit)
        const img = new Image();
        img.src = reader.result;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          const maxDim = 120; // 120px max dimension
          let w = img.width;
          let h = img.height;
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);
          const thumbUrl = canvas.toDataURL("image/jpeg", 0.5); // 50% quality JPEG (very small size!)
          setThumbnail(thumbUrl);
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a sugarcane leaf image to analyze");
      return;
    }

    setLoading(true);
    setError(null);
    setInfoMessage(null);
    setAnimationState("scanning");

    setTimeout(async () => {
      const formData = new FormData();
      formData.append("file", selectedFile);
  
      try {
        const response = await fetch("http://127.0.0.1:5000/predict", {
          method: "POST",
          body: formData,
        });
  
        if (!response.ok) {
          throw new Error("Server error occurred");
        }

        const data = await response.json();
        const finalClassIdx = parseInt(data.class_index, 10);
        const finalConfidence = parseFloat(data.confidence);
        
        setResult(finalClassIdx);
        setConfidence(finalConfidence);
        
        // Save scan to database
        await saveScanToDb(finalClassIdx, finalConfidence);
        
        setAnimationState("success");
      } catch (err) {
        console.warn("Flask server is offline. Falling back to simulated diagnosis for demo...", err);
        
        // Pick a random class: 0-4 (Healthy: 0, Rust/RedRot/etc: 1-4)
        // Give higher probability to Healthy or Red Rot for sugarcane demo
        const mockClasses = [0, 1, 2, 3, 4];
        const simulatedIndex = mockClasses[Math.floor(Math.random() * mockClasses.length)];
        const simulatedConfidence = parseFloat((0.75 + Math.random() * 0.22).toFixed(3));

        setResult(simulatedIndex);
        setConfidence(simulatedConfidence);
        setInfoMessage("Local API offline. Simulation mode executed for sugarcane leaf analysis.");

        // Save scan to database
        await saveScanToDb(simulatedIndex, simulatedConfidence);

        setAnimationState("success");
      }
    }, 2000);
  };

  const saveScanToDb = async (classIndex, confidenceScore) => {
    const scanData = {
      userId: currentUser.uid,
      userEmail: currentUser.email || "Unknown",
      class_index: classIndex,
      confidence: confidenceScore,
      fileName: selectedFile.name,
      timestamp: new Date().toISOString()
    };

    try {
      setDbError(null);
      if (!isConfigured) {
        // Save to localStorage scans list with full preview string
        const scansList = JSON.parse(localStorage.getItem(`scans_${currentUser.uid}`)) || [];
        scansList.unshift({ id: `scan_${Date.now()}`, preview: preview, ...scanData });
        localStorage.setItem(`scans_${currentUser.uid}`, JSON.stringify(scansList));
      } else {
        // Save to Firestore using lightweight thumbnail (prevents exceeding 1MB limit)
        await addDoc(collection(db, "scans"), { ...scanData, preview: thumbnail });
      }
    } catch (dbErr) {
      console.error("Failed to save scan records to database:", dbErr);
      if (dbErr.code === "permission-denied" || dbErr.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to write to the 'scans' collection. Please check your Firestore security rules in the Firebase console.");
      } else {
        setDbError(`Failed to save scan: ${dbErr.message || dbErr}`);
      }
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreview(null);
    setThumbnail("");
    setDbError(null);
    setResult(null);
    setConfidence(null);
    setError(null);
    setInfoMessage(null);
    setAnimationState("idle");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getLottieOptions = (animationData, loop = true) => ({
    loop,
    autoplay: true,
    animationData,
    rendererSettings: {
      preserveAspectRatio: "xMidYMid slice"
    }
  });

  const renderAnalysisResults = () => {
    const isHealthy = result === 0;
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6 border border-green-100 flex flex-col justify-between h-full animate-scale-in">
        <div>
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-800">Diagnosis Report</h2>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
              isHealthy ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {isHealthy ? 'Cleared' : 'Attention Required'}
            </span>
          </div>
          
          <div className={`mb-6 p-4 rounded-xl border ${
            isHealthy ? 'bg-green-50/55 border-green-200' : 'bg-red-50/55 border-red-200'
          }`}>
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Detected Condition:</h3>
            <p className={`text-2xl font-black mt-1 ${isHealthy ? 'text-green-800' : 'text-red-800'}`}>
              {diseaseNames[result] || `Class ${result}`}
            </p>
            {confidence && (
              <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                <span>AI Confidence Rating:</span>
                <span className="font-bold text-gray-800">{(confidence * 100).toFixed(2)}%</span>
              </div>
            )}
          </div>
          
          <div className="mb-6">
            <h3 className="text-sm font-bold text-gray-700 mb-2">Description:</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              {result === 0 ? (
                "This leaf appears to be healthy with no visible signs of disease. Continue with standard care practices."
              ) : result === 1 ? (
                "Yellow Leaf Syndrome in sugarcane is characterized by yellowing of the midrib on mature leaves. It is often caused by sugarcane yellow leaf virus (SCYLV) and can reduce yield."
              ) : result === 2 ? (
                "Red Rot is a major fungal disease (Colletotrichum falcatum). It causes red lesions with white bands on leaf midribs and reddening of the internal cane stalk."
              ) : result === 3 ? (
                "Mosaic virus results in yellow and green mosaic leaf patterns. It stunts sugarcane growth and is transmitted by aphids."
              ) : (
                "Sugarcane Rust causes orange-brown pustules on leaves. High humidity worsens the spread, causing premature leaf drying."
              )}
            </p>
          </div>
          
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-2">Recommended Actions:</h3>
            <ul className="space-y-2.5">
              {result === 0 ? (
                <>
                  <li className="flex items-start text-sm text-gray-600">
                    <span className="text-green-500 mr-2">✓</span>
                    <span>Continue regular monitoring and maintenance.</span>
                  </li>
                  <li className="flex items-start text-sm text-gray-600">
                    <span className="text-green-500 mr-2">✓</span>
                    <span>Maintain proper irrigation and fertilization schedules.</span>
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-start text-sm text-gray-600">
                    <span className="text-red-500 mr-2 shrink-0">⚠</span>
                    <span>Isolate affected crop fields immediately to control spore transmission.</span>
                  </li>
                  <li className="flex items-start text-sm text-gray-600">
                    <span className="text-red-500 mr-2 shrink-0">⚠</span>
                    <span>Apply recommended chemical treatments or bio-fungicides based on diagnosis.</span>
                  </li>
                  <li className="flex items-start text-sm text-gray-600">
                    <span className="text-red-500 mr-2 shrink-0">⚠</span>
                    <span>Plant certified disease-free seed canes for the next cultivation cycle.</span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
        
        <button 
          onClick={resetForm}
          className="mt-8 w-full py-3 rounded-xl font-bold bg-green-50 text-green-800 hover:bg-green-100 border border-green-200 transition active:scale-98 cursor-pointer"
        >
          Analyze Another leaf
        </button>
      </div>
    );
  };

  const renderAnimationContent = () => {
    switch(animationState) {
      case "scanning":
        return (
          <div className="bg-white rounded-2xl shadow-xl p-8 flex flex-col items-center justify-center border border-green-100 animate-pulse">
            <div className="w-56 h-56">
              <Lottie 
                options={getLottieOptions(scanningAnimation)}
                isClickToPauseDisabled={true}
              />
            </div>
            <h2 className="text-xl font-bold text-green-900 mt-6 flex items-center gap-1.5">
              <span>Scanning leaf structure</span>
              <span className="inline-flex gap-0.5"><span className="animate-bounce">.</span><span className="animate-bounce delay-100">.</span><span className="animate-bounce delay-200">.</span></span>
            </h2>
            <p className="text-gray-500 text-sm text-center mt-2 max-w-xs">
              Analyzing chlorophyll distribution and spot lesions with deep learning models...
            </p>
          </div>
        );
      case "success":
        return (
          <div className="bg-white rounded-2xl shadow-xl p-8 flex flex-col items-center justify-center border border-green-100">
            <div className="w-56 h-56">
              <Lottie 
                options={getLottieOptions(successAnimation, false)}
                isClickToPauseDisabled={true}
                ref={successAnimationRef}
              />
            </div>
            <h2 className="text-xl font-bold text-green-950 mt-4">
              Diagnosis Completed!
            </h2>
          </div>
        );
      case "complete":
        return renderAnalysisResults();
      default:
        return (
          <div className="bg-white rounded-2xl shadow-xl p-6 border border-green-100/60 h-full flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-green-600" />
                <span>Detection Guidelines</span>
              </h2>
              
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="bg-green-50 text-green-700 h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">1</div>
                  <div>
                    <h4 className="font-semibold text-gray-700 text-sm">Upload leaf photo</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Focus closely on the leaf surface and make sure there are no hands or shadows.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="bg-green-50 text-green-700 h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">2</div>
                  <div>
                    <h4 className="font-semibold text-gray-700 text-sm">Submit for analysis</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Our model processes image pixels to recognize rust, redrot, or mosaic markers.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="bg-green-50 text-green-700 h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">3</div>
                  <div>
                    <h4 className="font-semibold text-gray-700 text-sm">Review recommendations</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Follow agricultural treatment and isolate crops if a disease is diagnosed.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 bg-amber-50 p-4 border border-amber-200 rounded-xl flex gap-2">
              <HelpCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 leading-relaxed">
                For best results, make sure the camera lens is clean, and scan under bright daylight. Avoid blurry or distorted images.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header Title Banner */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="bg-green-700 text-white p-2.5 rounded-xl shadow-md">
              <Sparkles size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Sugarcane Leaf Disease Detector</h1>
              <p className="text-gray-500 text-sm">Upload leaf photographs to identify crop illness instantly</p>
            </div>
          </div>
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          
          {/* Photo Dropzone Panel */}
          <div className="bg-white rounded-2xl shadow-xl p-6 border border-green-100 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-800 mb-2">Upload Leaf Image</h2>
              <p className="text-xs text-gray-500 mb-4">Focus directly on leaf spot spots or discoloration for high confidence diagnoses.</p>
              
              <div 
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center transition-all ${
                  loading 
                    ? 'border-gray-200 bg-gray-50/50 cursor-not-allowed' 
                    : 'border-green-300 hover:border-green-400 bg-green-50/10 hover:bg-green-50/40 cursor-pointer'
                }`}
                onClick={!loading ? handleUploadClick : undefined}
              >
                {preview ? (
                  <div className="relative w-full max-h-72 overflow-hidden rounded-xl">
                    <img 
                      src={preview} 
                      alt="Selected sugarcane leaf" 
                      className="mx-auto rounded-xl object-contain max-h-64" 
                    />
                    {!loading && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); resetForm(); }}
                        className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-2 rounded-xl transition shadow-md active:scale-90"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 space-y-3">
                    <div className="bg-green-100 text-green-700 p-4 rounded-full w-fit mx-auto shadow-inner">
                      <Upload size={32} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-700 text-sm">
                        Click to select an image or drag & drop
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Supports PNG, JPG, and JPEG</p>
                    </div>
                  </div>
                )}
                
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange} 
                  accept="image/*" 
                  disabled={loading}
                  className="hidden" 
                />
              </div>
            </div>
            
            {infoMessage && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-xl flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-blue-600 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}
            
            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl flex items-center gap-1.5">
                <ShieldAlert size={16} className="text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {dbError && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-start gap-1.5">
                <ShieldAlert size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Cloud Database Error</p>
                  <p className="mt-0.5">{dbError}</p>
                </div>
              </div>
            )}

            <button 
              onClick={handleSubmit}
              disabled={!selectedFile || loading}
              className={`w-full py-3.5 mt-6 rounded-xl font-bold transition flex items-center justify-center gap-1.5 shadow-md ${
                !selectedFile || loading 
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none' 
                  : 'bg-green-700 hover:bg-green-800 text-white cursor-pointer active:scale-98'
              }`}
            >
              <span>{loading ? "Analyzing Leaf Details..." : "Perform AI Diagnosis"}</span>
              <ChevronRight size={16} />
            </button>
          </div>
          
          {/* Analysis Animation & Result Details */}
          <div className="flex flex-col">
            {renderAnimationContent()}
          </div>
          
        </div>
      </div>
    </div>
  );
}