import { useNavigate } from "react-router-dom";
import LanguageSwitcher from "./i18n/LanguageSwitcher";
import { useLanguage } from "./i18n/LanguageProvider";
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

          <section className="portal-course-grid" aria-label={t("portalTitle")}>
            <button className="portal-course-card portal-course-card--arabic" type="button"
              onClick={() => navigate("/arabic/")} aria-label={t("startArabic")}>
              <span className="portal-course-symbol" lang="ar" dir="rtl" aria-hidden="true">ا</span>
              <span className="portal-course-copy">
                <span className="portal-course-title">{t("arabicCourse")}</span>
                <span className="portal-course-description">{t("arabicCourseDescription")}</span>
              </span>
              <span className="portal-course-arrow" aria-hidden="true">→</span>
            </button>

            <button className="portal-course-card portal-course-card--names" type="button"
              onClick={() => navigate("/names/")} aria-label={t("startNames")}>
              <span className="portal-course-symbol portal-course-symbol--names" lang="ar" dir="rtl" aria-hidden="true">ﷲ</span>
              <span className="portal-course-copy">
                <span className="portal-course-title">{t("namesCourse")}</span>
                <span className="portal-course-description">{t("namesCourseDescription")}</span>
              </span>
              <span className="portal-course-arrow" aria-hidden="true">→</span>
            </button>
          </section>
        </section>

        <footer className="portal-footer">{t("portalFooter")}</footer>
      </div>
    </main>
  );
}
