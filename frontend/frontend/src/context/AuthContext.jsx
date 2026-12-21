import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db, isConfigured } from "../firebase";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Mock Authentication Fallback for local testing
  const mockRegister = async (email, password, farmDetails) => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    const mockUser = {
      uid: "mock-user-id-123",
      email: email,
      displayName: farmDetails.name || "Mock Farmer",
      isMock: true
    };
    const isAdmin = email.toLowerCase() === "adminofficial@gmail.com";
    const mockData = {
      name: farmDetails.name || (isAdmin ? "System Admin" : "Mock Farmer"),
      farmName: farmDetails.farmName || "Green Valley Farm",
      location: farmDetails.location || "Midwest Region",
      landSize: farmDetails.landSize || "180 acres",
      role: isAdmin ? "admin" : "farmer",
      accountType: isAdmin ? "Admin" : "Standard",
      memberSince: new Date().getFullYear().toString(),
      email: email,
    };
    localStorage.setItem("mock_user", JSON.stringify(mockUser));
    localStorage.setItem("mock_user_data", JSON.stringify(mockData));
    setCurrentUser(mockUser);
    setUserData(mockData);
    return mockUser;
  };

  const mockLogin = async (email, password) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const savedUser = localStorage.getItem("mock_user");
    const savedData = localStorage.getItem("mock_user_data");
    
    if (savedUser && savedData) {
      const parsedUser = JSON.parse(savedUser);
      if (parsedUser.email === email) {
        setCurrentUser(parsedUser);
        const data = JSON.parse(savedData);
        // Force admin role if mock logging in with admin email
        const isAdmin = email.toLowerCase() === "adminofficial@gmail.com";
        if (isAdmin) {
          data.role = "admin";
          data.accountType = "Admin";
        } else {
          data.role = "farmer";
          data.accountType = "Standard";
        }
        setUserData(data);
        return parsedUser;
      }
    }
    
    // Default fallback if no user was registered
    const isAdmin = email.toLowerCase() === "adminofficial@gmail.com";
    const defaultUser = {
      uid: "mock-user-id-123",
      email: email,
      displayName: isAdmin ? "System Admin" : "John Farmer",
      isMock: true
    };
    const defaultData = {
      name: isAdmin ? "System Admin" : "John Farmer",
      farmName: "Green Valley Farm",
      location: "Midwest Region",
      landSize: "185 acres",
      role: isAdmin ? "admin" : "farmer",
      accountType: isAdmin ? "Admin" : "Standard",
      memberSince: "2023",
      email: email,
    };
    localStorage.setItem("mock_user", JSON.stringify(defaultUser));
    localStorage.setItem("mock_user_data", JSON.stringify(defaultData));
    setCurrentUser(defaultUser);
    setUserData(defaultData);
    return defaultUser;
  };

  const mockLogout = async () => {
    localStorage.removeItem("mock_user");
    // We can keep mock_user_data in localStorage so it remembers the profile
    setCurrentUser(null);
    setUserData(null);
  };

  const mockUpdateProfile = async (farmDetails) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const currentData = userData || {};
    const newData = { ...currentData, ...farmDetails };
    localStorage.setItem("mock_user_data", JSON.stringify(newData));
    setUserData(newData);
    
    if (currentUser) {
      const updatedUser = { ...currentUser, displayName: farmDetails.name || currentUser.displayName };
      localStorage.setItem("mock_user", JSON.stringify(updatedUser));
      setCurrentUser(updatedUser);
    }
  };

  // Real/Mock Handlers
  async function register(email, password, farmDetails) {
    if (!isConfigured) {
      return mockRegister(email, password, farmDetails);
    }
    
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    await updateProfile(user, {
      displayName: farmDetails.name
    });

    const isAdmin = email.toLowerCase() === "adminofficial@gmail.com";
    const info = {
      name: farmDetails.name,
      farmName: farmDetails.farmName,
      location: farmDetails.location,
      landSize: farmDetails.landSize,
      role: isAdmin ? "admin" : "farmer",
      accountType: isAdmin ? "Admin" : "Standard",
      memberSince: new Date().getFullYear().toString(),
      email: email,
      createdAt: new Date().toISOString()
    };

    await setDoc(doc(db, "users", user.uid), info);
    setUserData(info);
    setCurrentUser(user);
    return user;
  }

  async function login(email, password) {
    if (!isConfigured) {
      return mockLogin(email, password);
    }
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  }

  async function logout() {
    if (!isConfigured) {
      return mockLogout();
    }
    await signOut(auth);
    setUserData(null);
  }

  async function updateProfileData(farmDetails) {
    if (!isConfigured) {
      return mockUpdateProfile(farmDetails);
    }
    if (!currentUser) return;
    
    const userDocRef = doc(db, "users", currentUser.uid);
    await updateDoc(userDocRef, farmDetails);
    
    if (farmDetails.name) {
      await updateProfile(auth.currentUser, {
        displayName: farmDetails.name
      });
    }
    
    setUserData((prev) => ({ ...prev, ...farmDetails }));
  }

  // Effect to listen to Auth State
  useEffect(() => {
    if (!isConfigured) {
      const savedUser = localStorage.getItem("mock_user");
      const savedData = localStorage.getItem("mock_user_data");
      if (savedUser && savedData) {
        setCurrentUser(JSON.parse(savedUser));
        setUserData(JSON.parse(savedData));
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            setUserData(docSnap.data());
          } else {
            // fallback in case doc wasn't created
            const fallbackInfo = {
              name: user.displayName || "Farmer",
              farmName: "My Farm",
              location: "Unknown",
              landSize: "0 acres",
              accountType: "Standard",
              memberSince: new Date().getFullYear().toString(),
              email: user.email
            };
            await setDoc(userDocRef, fallbackInfo);
            setUserData(fallbackInfo);
          }
        } catch (error) {
          console.error("Error fetching user data from Firestore:", error);
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function resetPassword(email) {
    if (!isConfigured) {
      await new Promise((resolve) => setTimeout(resolve, 850));
      return true;
    }
    await sendPasswordResetEmail(auth, email);
  }

  const value = {
    currentUser,
    userData,
    loading,
    login,
    register,
    logout,
    updateProfileData,
    resetPassword,
    isConfigured
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
