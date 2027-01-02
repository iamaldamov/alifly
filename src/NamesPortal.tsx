import { Link } from "react-router-dom";
import LanguageSwitcher from "./i18n/LanguageSwitcher";
import { useLanguage } from "./i18n/LanguageProvider";
import "./names-portal.css";
import "./modern-module-experience.css";
import SeoResourceNavigation from "./SeoResourceNavigation";

const NAMES_APP_URL = "https://iamaldamov.github.io/99-names-of-allah/";

export default function NamesPortal() {
  const { t } = useLanguage();
  return (
    <main className="names-portal">
      <div className="names-portal-app">
      <header className="names-portal-header">
        <Link className="names-portal-back" to="/">
          {t("allDirections")}
        </Link>
        <div className="names-portal-heading">
          <span className="names-portal-brand">ALIFLY</span><span className="names-portal-divider" aria-hidden="true">/</span><span>{t("namesCourse")}</span>
        </div>
        <div className="names-portal-actions">
          <LanguageSwitcher />
          <a className="names-portal-open" href={NAMES_APP_URL} target="_blank" rel="noopener noreferrer">{t("openCourseSeparately")} <span aria-hidden="true">↗</span></a>
        </div>
      </header>
      <p className="names-portal-note">{t("namesAppNote")}</p>
      <section className="names-portal-frame" aria-label={t("namesCourse")}>
        <iframe className="names-portal-iframe" src={NAMES_APP_URL}
          title={t("namesCourse")} loading="eager"
          referrerPolicy="strict-origin-when-cross-origin" allow="clipboard-read; clipboard-write" />
      </section>
      </div>
      <SeoResourceNavigation variant="names" />
    </main>
  );
}
