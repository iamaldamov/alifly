import { useNavigate } from "react-router-dom";
import LanguageSwitcher from "./i18n/LanguageSwitcher";
import { useLanguage } from "./i18n/LanguageProvider";
import { platformModules } from "./platform/modules";
import "./portal-home.css";

export default function PortalHome() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <a className="portal-brand" href={import.meta.env.BASE_URL} aria-label="ALIFLY — home">
            <span className="portal-brand-mark" aria-hidden="true">أ</span>
            <span>ALIFLY</span>
          </a>
          <LanguageSwitcher />
        </header>

        <section className="portal-main" aria-labelledby="portal-title">
          <div className="portal-intro">
            <p className="portal-eyebrow">{t("portalEyebrow")}</p>
            <h1 id="portal-title">{t("portalTitle")}</h1>
            <p className="portal-description">{t("portalDescription")}</p>
          </div>

          <aside className="portal-maintenance-note" role="status" aria-live="polite">
            <span className="portal-maintenance-icon" aria-hidden="true">⚙</span>
            <span className="portal-maintenance-copy">
              <strong>{t("portalMaintenanceTitle")}</strong>
              <span>{t("portalMaintenanceDescription")}</span>
            </span>
          </aside>

          <section className="portal-course-grid" aria-label={t("portalTitle")}>
            {platformModules.map((module) => (
              <button
                key={module.id}
                className={`portal-course-card portal-course-card--${module.id}`}
                type="button"
                onClick={() => navigate(module.route)}
                aria-label={t(module.actionLabelKey)}
              >
                <span className="portal-course-symbol" lang="ar" dir="rtl" aria-hidden="true">
                  {module.symbol}
                </span>
                <span className="portal-course-copy">
                  <span className="portal-course-title">{t(module.titleKey)}</span>
                  <span className="portal-course-description">{t(module.descriptionKey)}</span>
                </span>
                <span className="portal-course-arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </section>
        </section>

        <footer className="portal-footer">{t("portalFooter")}</footer>
      </div>
    </main>
  );
}
