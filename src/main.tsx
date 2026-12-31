import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
const App = lazy(() => import("./App"));
import PortalHome from "./PortalHome";
import NamesPortal from "./NamesPortal";
import { AuthProvider } from "./auth/AuthContext";
import { LanguageProvider } from "./i18n/LanguageProvider";
import "./styles.css";
import "./i18n/language-switcher.css";

function AppRoute() {
  return (
    <AuthProvider>
      <Suspense fallback={<main className="app-route-loading" role="status" aria-busy="true"><span aria-hidden="true">ا</span><strong>ALIFLY</strong><p>Открываем учебный раздел…</p></main>}>
        <App />
      </Suspense>
    </AuthProvider>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LanguageProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/" element={<PortalHome />} />
          <Route path="/arabic" element={<AppRoute />} />
          <Route path="/arabic/*" element={<AppRoute />} />
          <Route path="/names" element={<NamesPortal />} />
          <Route path="/names/*" element={<NamesPortal />} />
          <Route path="/lessons" element={<AppRoute />} />
          <Route path="/lessons/*" element={<AppRoute />} />
          <Route path="/login" element={<AppRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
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
