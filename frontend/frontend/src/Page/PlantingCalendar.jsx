import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db, isConfigured } from "../firebase";
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { Calendar as CalendarIcon, Plus, Trash2, CheckCircle, Clock, Tag, ArrowRight } from "lucide-react";

export default function PlantingCalendar() {
  const { currentUser } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [crop, setCrop] = useState("");
  const [task, setTask] = useState("Sowing");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  const loadSchedules = async () => {
    try {
      setLoading(true);
      setDbError(null);
      if (!isConfigured) {
        // Mock fallback
        const mockSchedules = JSON.parse(localStorage.getItem(`schedules_${currentUser.uid}`)) || [
          { id: "1", crop: "Wheat", task: "Sowing", date: "2026-07-15", notes: "Plant winter wheat varieties", completed: false },
          { id: "2", crop: "Soybeans", task: "Fertilization", date: "2026-07-20", notes: "Apply nitrogen-rich fertilizer", completed: false },
          { id: "3", crop: "Corn", task: "Irrigation", date: "2026-07-05", notes: "Morning cycle - 2 hours", completed: true }
        ];
        setSchedules(mockSchedules);
      } else {
        const q = query(collection(db, "schedules"), where("userId", "==", currentUser.uid));
        const querySnapshot = await getDocs(q);
        const fetched = [];
        querySnapshot.forEach((doc) => {
          fetched.push({ id: doc.id, ...doc.data() });
        });
        // Sort by date ascending
        fetched.sort((a, b) => new Date(a.date) - new Date(b.date));
        setSchedules(fetched);
      }
    } catch (err) {
      console.error("Error loading schedules:", err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to read schedules. Please check your Firestore security rules in the Firebase console.");
      } else {
        setDbError(`Failed to load schedules: ${err.message || err}`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, [currentUser]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!crop || !date) return;

    const newSchedule = {
      crop,
      task,
      date,
      notes,
      completed: false,
      userId: currentUser.uid,
      createdAt: new Date().toISOString()
    };

    try {
      setDbError(null);
      if (!isConfigured) {
        const updated = [...schedules, { id: Date.now().toString(), ...newSchedule }];
        localStorage.setItem(`schedules_${currentUser.uid}`, JSON.stringify(updated));
        setSchedules(updated);
      } else {
        const docRef = await addDoc(collection(db, "schedules"), newSchedule);
        setSchedules([...schedules, { id: docRef.id, ...newSchedule }]);
      }
      setCrop("");
      setNotes("");
      setDate("");
    } catch (err) {
      console.error("Failed to add schedule:", err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to save schedule. Please check your Firestore security rules in the Firebase console.");
      } else {
        setDbError(`Failed to add event: ${err.message || err}`);
      }
    }
  };

  const handleToggleComplete = async (id, currentVal) => {
    try {
      setDbError(null);
      if (!isConfigured) {
        const updated = schedules.map(item => 
          item.id === id ? { ...item, completed: !currentVal } : item
        );
        localStorage.setItem(`schedules_${currentUser.uid}`, JSON.stringify(updated));
        setSchedules(updated);
      } else {
        const docRef = doc(db, "schedules", id);
        await updateDoc(docRef, { completed: !currentVal });
        setSchedules(schedules.map(item => 
          item.id === id ? { ...item, completed: !currentVal } : item
        ));
      }
    } catch (err) {
      console.error(err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to update event status. Check your Firestore security rules.");
      } else {
        setDbError(`Failed to update status: ${err.message || err}`);
      }
    }
  };

  const handleDelete = async (id) => {
    try {
      setDbError(null);
      if (!isConfigured) {
        const updated = schedules.filter(item => item.id !== id);
        localStorage.setItem(`schedules_${currentUser.uid}`, JSON.stringify(updated));
        setSchedules(updated);
      } else {
        await deleteDoc(doc(db, "schedules", id));
        setSchedules(schedules.filter(item => item.id !== id));
      }
    } catch (err) {
      console.error(err);
      if (err.code === "permission-denied" || err.message?.includes("permission")) {
        setDbError("Firebase Permission Denied: Unable to delete event. Check your Firestore security rules.");
      } else {
        setDbError(`Failed to delete event: ${err.message || err}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-green-50/20 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Input Form Panel */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100/60 lg:col-span-1 h-fit">
          <div className="flex items-center gap-2 mb-6 text-green-800">
            <Plus className="bg-green-100 text-green-700 p-1.5 rounded-lg" size={32} />
            <h2 className="text-xl font-bold">Add Schedule</h2>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Crop Name</label>
              <input
                type="text"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                placeholder="e.g. Sugarcane"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Task Category</label>
              <select
                value={task}
                onChange={(e) => setTask(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm bg-white"
              >
                <option value="Sowing">Sowing 🌾</option>
                <option value="Irrigation">Irrigation 💧</option>
                <option value="Fertilization">Fertilization 🌱</option>
                <option value="Pest Control">Pest Control 🛡️</option>
                <option value="Harvesting">Harvesting 🚜</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Target Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Notes / Instructions</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add special instructions..."
                rows="3"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition text-sm"
              ></textarea>
            </div>

            <button
              type="submit"
              className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-2.5 rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Schedule Event</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>

        {/* Schedule List Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-100/60">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-green-700 text-white p-2 rounded-xl">
                  <CalendarIcon size={22} />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-800">Planting Calendar</h1>
                  <p className="text-gray-500 text-sm">Dynamic task list and activity scheduler</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-green-100 text-green-800 rounded-full">
                {schedules.filter(s => !s.completed).length} Tasks Pending
              </span>
            </div>

            {dbError && (
              <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl flex gap-2.5 shadow-sm animate-pulse">
                <span className="text-amber-600 shrink-0 mt-0.5 text-lg">⚠️</span>
                <div>
                  <h4 className="font-bold text-xs text-amber-800">Database Sync Error</h4>
                  <p className="text-[11px] mt-0.5">{dbError}</p>
                  <div className="mt-2.5 bg-amber-100/50 p-2.5 rounded-lg border border-amber-200/50 text-[10px] font-mono text-amber-800">
                    <p className="font-bold mb-0.5">// Add this rule in your Firestore Rules panel:</p>
                    <p>match /schedules/&#123;document&#125; &#123;</p>
                    <p>&nbsp;&nbsp;allow read, write: if request.auth != null;</p>
                    <p>&#125;</p>
                  </div>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-green-700 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p className="text-gray-500 text-sm">Loading calendar...</p>
              </div>
            ) : schedules.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                <CalendarIcon size={40} className="mx-auto text-gray-300 mb-2" />
                <h3 className="font-semibold text-gray-700">No events scheduled</h3>
                <p className="text-gray-400 text-sm mt-1">Use the panel on the left to schedule your first activity.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {schedules.map((item) => (
                  <div 
                    key={item.id} 
                    className={`flex items-start justify-between p-4 rounded-xl border transition-all ${
                      item.completed 
                        ? "bg-gray-50/50 border-gray-150 opacity-70" 
                        : "bg-white border-green-100 hover:shadow-md hover:border-green-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button 
                        onClick={() => handleToggleComplete(item.id, item.completed)}
                        className={`mt-1 shrink-0 transition cursor-pointer ${
                          item.completed ? "text-green-600" : "text-gray-300 hover:text-green-600"
                        }`}
                      >
                        <CheckCircle size={20} fill={item.completed ? "currentColor" : "none"} />
                      </button>
                      
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className={`font-semibold text-gray-800 ${item.completed ? "line-through" : ""}`}>
                            {item.crop}
                          </h3>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
                            item.task === "Sowing" ? "bg-amber-100 text-amber-800" :
                            item.task === "Irrigation" ? "bg-blue-100 text-blue-800" :
                            item.task === "Fertilization" ? "bg-green-100 text-green-800" :
                            item.task === "Pest Control" ? "bg-purple-100 text-purple-800" :
                            "bg-orange-100 text-orange-800"
                          }`}>
                            <Tag size={10} />
                            {item.task}
                          </span>
                        </div>
                        
                        <p className="text-gray-600 text-sm mt-1">{item.notes}</p>
                        
                        <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                          <Clock size={12} />
                          <span>Target Date: {new Date(item.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => handleDelete(item.id)}
                      className="text-gray-400 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
