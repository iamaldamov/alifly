import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "./App";
import PortalHome from "./PortalHome";
import NamesPortal from "./NamesPortal";
import PrayerTimesPage from "./prayer-times/components/PrayerTimesPage";
import QadaPlannerPage from "./qada/QadaPlannerPage";
import FinancePage from "./finance/FinancePage";
import { AuthProvider } from "./auth/AuthContext";
import { LanguageProvider } from "./i18n/LanguageProvider";
import "./styles.css";
import "./loading-experience.css";
import "./forest-glass.css";
import "./experience-polish.css";
import "./lime-noir.css";
import "./level-placement.css";
import "./premium-interaction.css";
import "./expanded-hero.css";
import "./lesson-experience-polish.css";
import "./classic-monochrome.css";
import "./homepage-redesign.css";
import "./workspace-light-theme.css";
import "./auth-welcome.css";
import "./readability-and-practice.css";
import "./i18n/language-switcher.css";
import MotionEnhancements from "./MotionEnhancements";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LanguageProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <>
            <Routes>
              <Route path="/" element={<PortalHome />} />
              <Route path="/arabic" element={<App />} />
              <Route path="/arabic/*" element={<App />} />
              <Route path="/names" element={<NamesPortal />} />
              <Route path="/names/*" element={<NamesPortal />} />
              <Route path="/prayer-times" element={<PrayerTimesPage />} />
              <Route path="/prayer-times/*" element={<PrayerTimesPage />} />
              <Route path="/qada-prayers" element={<QadaPlannerPage />} />
              <Route path="/qada-prayers/*" element={<QadaPlannerPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/finance/*" element={<FinancePage />} />
              <Route path="/lessons" element={<App />} />
              <Route path="/lessons/*" element={<App />} />
              <Route path="/login" element={<App />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <MotionEnhancements />
          </>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  </React.StrictMode>
);

// Register the service worker only for the published production app.
// BASE_URL keeps the registration inside /alifly/ on GitHub Pages.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const serviceWorkerUrl = `${import.meta.env.BASE_URL}sw.js`;

    navigator.serviceWorker
      .register(serviceWorkerUrl, { scope: import.meta.env.BASE_URL })
      .catch((error: unknown) => {
        console.warn("ALIFLY: service worker registration failed.", error);
      });
  });
}
