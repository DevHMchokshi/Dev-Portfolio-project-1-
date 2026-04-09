// ============================================================
//  KKC JEWELLERS — Firebase Configuration
//  ⚠️  REPLACE the values below with your actual Firebase config
//  Firebase Console → Project Settings → Your apps → SDK setup
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// ⚠️ Paste YOUR firebaseConfig object here:
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "project1-b724c.firebaseapp.com",
  projectId: "project1-b724c",
  storageBucket: "project1-b724c.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
