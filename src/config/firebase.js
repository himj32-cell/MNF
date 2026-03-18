import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC4t_wWNDupsOp_hQuMkOPU7QCBrJhzGJY",
  authDomain: "woofsper-master-ax8z.firebaseapp.com",
  projectId: "woofsper-master-ax8z",
  storageBucket: "woofsper-master-ax8z.firebasestorage.app",
  messagingSenderId: "140312683384",
  appId: "1:140312683384:web:bb9136f79771fe8c2ade8d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
