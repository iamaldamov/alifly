import { useLocation } from "react-router-dom";
import { useLanguage } from "./i18n/LanguageProvider";
import routeData from "../seo/routes.json";

type SeoRoute = {
  path: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  kind: "home" | "hub" | "letter" | "lesson";
};

const routes = routeData as SeoRoute[];

export default function RouteLoadingExperience() {
  const location = useLocation();
  const { t } = useLanguage();
  const path = location.pathname.replace(/^\/arabic(?=\/|$)/, "") || "/";
  const isLessons = path === "/lessons" || path === "/lessons/";
  const isAlif = path === "/lessons/alif" || path === "/lessons/alif/";
  const route = isAlif ? routes.find((item) => item.path === "/lessons/alif/") : undefined;
  const title = isAlif ? (route?.h1 ?? "Арабская буква Алиф — ا") :
    isLessons ? t("learningTitle") : t("homeTitle");
  const description = isAlif ? (route?.summary ?? "Познакомься с арабскими буквами и закрепи знания на практике.") :
    isLessons ? t("learningDescription") : t("homeDescription");
  const eyebrow = isLessons ? t("learningEyebrow") : t("homeEyebrow");

  return (
    <main className="route-loading-shell" role="status" aria-busy="true">
      <aside className="route-loading-sidebar" aria-hidden="true">
        <span className="route-loading-brand-mark">ا</span>
        <strong>ALIFLY</strong>
        <span className="route-loading-caption">{t("arabicFromZero")}</span>
        <span className="route-loading-rule" />
        <span className="route-loading-nav-line" />
        <span className="route-loading-nav-line" />
        <span className="route-loading-nav-line" />
      </aside>

      <section className="route-loading-main">
        <header className="route-loading-topbar">
          <span>{isLessons ? t("lessons") : t("home")}</span>
          <span className="route-loading-status">{isAlif ? "Урок" : "ALIFLY"}</span>
        </header>
        <div className="route-loading-content">
          <p className="route-loading-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="route-loading-description">{description}</p>
          <div className="route-loading-placeholder" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p className="route-loading-message">Открываем учебный раздел…</p>
        </div>
      </section>
    </main>
  );
}
