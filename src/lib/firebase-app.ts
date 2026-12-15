import { getApp, getApps, initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyCuWhl7D_1pNBEbjh5YR_rY8RTfMZ48R0Y",
  authDomain: "alifly.firebaseapp.com",
  projectId: "alifly",
  storageBucket: "alifly.firebasestorage.app",
  messagingSenderId: "494936616984",
  appId: "1:494936616984:web:cd60f9443fc34a65f5d36d",
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
