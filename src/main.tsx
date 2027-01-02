import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
const App = lazy(() => import("./App"));
const PortalHome = lazy(() => import("./PortalHome"));
const NamesPortal = lazy(() => import("./NamesPortal"));
const PrayerTimesPage = lazy(() => import("./prayer-times/components/PrayerTimesPage"));
const QadaPlannerPage = lazy(() => import("./qada/QadaPlannerPage"));
const FinancePage = lazy(() => import("./finance/FinancePage"));
import RouteLoadingExperience from "./RouteLoadingExperience";
import PlatformMobileNavigation from "./PlatformMobileNavigation";
import { AuthProvider } from "./auth/AuthContext";
import { LanguageProvider } from "./i18n/LanguageProvider";
import "./base.css";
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
import "./platform-modules-theme.css";
import "./modern-app-experience.css";
import MotionEnhancements from "./MotionEnhancements";

function AppRoute() {
  return (
    <Suspense fallback={<RouteLoadingExperience />}>
      <App />
    </Suspense>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LanguageProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <>
            <Suspense fallback={<RouteLoadingExperience />}>
            <Routes>
              <Route path="/" element={<PortalHome />} />
              <Route path="/arabic" element={<AppRoute />} />
              <Route path="/arabic/*" element={<AppRoute />} />
              <Route path="/names" element={<NamesPortal />} />
              <Route path="/names/*" element={<NamesPortal />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/finance/*" element={<FinancePage />} />
              <Route path="/prayer-times" element={<PrayerTimesPage />} />
              <Route path="/prayer-times/*" element={<PrayerTimesPage />} />
              <Route path="/qada-prayers" element={<QadaPlannerPage />} />
              <Route path="/qada-prayers/*" element={<QadaPlannerPage />} />
              <Route path="/lessons" element={<AppRoute />} />
              <Route path="/lessons/*" element={<AppRoute />} />
              <Route path="/login" element={<AppRoute />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            <PlatformMobileNavigation />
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
