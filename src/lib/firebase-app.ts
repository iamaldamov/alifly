import { getApp, getApps, initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const firebaseConfig = {
  apiKey: "AIzaSyCuWhl7D_1pNBEbjh5YR_rY8RTfMZ48R0Y",
  authDomain: "alifly.firebaseapp.com",
  projectId: "alifly",
  storageBucket: "alifly.firebasestorage.app",
  messagingSenderId: "494936616984",
  appId: "1:494936616984:web:cd60f9443fc34a65f5d36d",
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// App Check stays opt-in until the matching reCAPTCHA v3 site key is configured
// in the hosting environment and the provider is registered in Firebase Console.
// Do not enforce App Check in production until real-device traffic is verified.
const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY?.trim();

if (appCheckSiteKey && typeof window !== "undefined") {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}
