import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCPo7jJbZLOQTRWyociaLnsIpMtvuspnQI",
  authDomain: "moongnyangfit.firebaseapp.com",
  projectId: "moongnyangfit",
  storageBucket: "moongnyangfit.firebasestorage.app",
  messagingSenderId: "853051557319",
  appId: "1:853051557319:web:19348b387cb735073805e2"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// [Global Debug Log] 리다이렉트 후 에러를 추적하기 위해 로컬 스토리지를 사용합니다.
const persistLog = (msg) => {
  try {
    const logs = JSON.parse(localStorage.getItem('MoongNyangFit_logs') || '[]');
    const newLog = `${new Date().toLocaleTimeString()}: ${msg}`;
    localStorage.setItem('MoongNyangFit_logs', JSON.stringify([newLog, ...logs].slice(0, 20)));
    console.log("PERSISTLOG:", newLog);
  } catch { /* localStorage not available */ }
};

export { auth, db, storage, persistLog };
