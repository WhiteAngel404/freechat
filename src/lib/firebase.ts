import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBrDgGrGqW-AD8xYh2ikwqBhjP8g_vOUfg",
  authDomain: "hello-bc6e4.firebaseapp.com",
  projectId: "hello-bc6e4",
  storageBucket: "hello-bc6e4.firebasestorage.app",
  messagingSenderId: "716896807448",
  appId: "1:716896807448:web:f8e3679da9c04bf9f8716d",
  measurementId: "G-6589FSR8GQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;