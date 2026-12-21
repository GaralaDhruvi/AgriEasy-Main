import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, limit, query } from "firebase/firestore";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read .env file manually without external libraries
const envPath = join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = (match[2] || "").trim();
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  });
}

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

console.log("Firebase Config loaded:", { ...firebaseConfig, apiKey: "REDACTED" });

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function runTest() {
  try {
    console.log("Attempting to write a test document to 'scans' collection...");
    const docRef = await addDoc(collection(db, "scans"), {
      userId: "test-system-uid",
      class_index: 0,
      confidence: 0.99,
      fileName: "system_test.png",
      timestamp: new Date().toISOString(),
      preview: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    });
    console.log("Success! Document written with ID:", docRef.id);
    
    console.log("Attempting to read documents from 'scans' collection...");
    const querySnapshot = await getDocs(query(collection(db, "scans"), limit(1)));
    console.log(`Success! Retrieved ${querySnapshot.size} documents.`);
    querySnapshot.forEach(doc => {
      console.log("Sample Document Data:", doc.id, doc.data());
    });
  } catch (error) {
    console.error("Firebase Test Failed!");
    console.error("Error Code:", error.code);
    console.error("Error Message:", error.message);
  }
}

runTest();
