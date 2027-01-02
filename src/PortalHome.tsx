import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import LanguageSwitcher from "./i18n/LanguageSwitcher";
import { useLanguage } from "./i18n/LanguageProvider";
import { platformModules } from "./platform/modules";
import "./portal-home.css";

const moduleIcons: Record<string, string> = {
  arabic: "ا", names: "✦", "prayer-times": "◷", qada: "✓", finance: "¤",
};

export default function PortalHome() {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const menu = document.getElementById("portal-app-menu");
    const focusableItems = () => Array.from(
      menu?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
    ).filter((element) => element.getClientRects().length > 0);

    focusableItems()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusableItems();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      menuTriggerRef.current?.focus();
    };
  }, [menuOpen]);

  const featured = platformModules.find((module) => module.id === "arabic");
  const secondary = platformModules.filter((module) => module.id !== "arabic");

  return (
    <main className="portal-page app-dashboard">
      <div className="portal-orb portal-orb--one" aria-hidden="true" />
      <div className="portal-orb portal-orb--two" aria-hidden="true" />
      <div className="portal-container">
        <header className="portal-header">
          <Link className="portal-brand" to="/" aria-label={`ALIFLY — ${t("home")}`}>
            <span className="portal-brand-mark" aria-hidden="true">أ</span>
            <span>ALIFLY</span><span className="portal-brand-caption">{t("brandCaption")}</span>
          </Link>
          <div className="portal-header-actions">
            <LanguageSwitcher />
            <button ref={menuTriggerRef} className="portal-menu-trigger" type="button" aria-label={t("openAppMenu")}
              aria-expanded={menuOpen} aria-controls="portal-app-menu" onClick={() => setMenuOpen((open) => !open)}>
              <span /><span /><span />
            </button>
          </div>
        </header>

        {menuOpen && (
          <div className="portal-menu-backdrop" role="dialog" aria-modal="true" aria-label={t("mainNavigation")} onClick={() => setMenuOpen(false)}>
            <nav id="portal-app-menu" className="portal-app-menu" aria-label={t("mainNavigation")}
              onClick={(event) => event.stopPropagation()}>
              <div className="portal-menu-heading">
                <span className="portal-brand-mark" aria-hidden="true">أ</span>
                <div><strong>ALIFLY</strong><small>{t("appMenuCaption")}</small></div>
                <button type="button" className="portal-menu-close" onClick={() => setMenuOpen(false)} aria-label={t("close")}>×</button>
              </div>
              {platformModules.map((module) => (
                <Link key={module.id} to={module.route} onClick={() => setMenuOpen(false)} className="portal-menu-link">
                  <span className={`portal-menu-icon portal-menu-icon--${module.id}`} aria-hidden="true">{moduleIcons[module.id]}</span>
                  <span><strong>{t(module.titleKey)}</strong><small>{t(module.descriptionKey)}</small></span>
                  <span className="portal-menu-arrow" aria-hidden="true">›</span>
                </Link>
              ))}
              <p className="portal-menu-footnote">{t("portalFooter")}</p>
            </nav>
          </div>
        )}

        <section className="portal-main" aria-labelledby="portal-title">
          <div className="portal-welcome">
            <p className="portal-eyebrow">{t("appWelcomeEyebrow")}</p>
            <h1 id="portal-title">{t("appWelcomeTitle")}</h1>
            <p className="portal-description">{t("appWelcomeDescription")}</p>
          </div>

          {featured && (
            <Link className="portal-feature-card" to={featured.route}>
              <div className="portal-feature-copy">
                <span className="portal-feature-kicker">{t("featuredLearning")}</span>
                <h2>{t(featured.titleKey)}</h2>
                <p>{t(featured.descriptionKey)}</p>
                <span className="portal-feature-action">{t("openLearning")} <span aria-hidden="true">↗</span></span>
              </div>
              <div className="portal-feature-art" aria-hidden="true">
                <span className="portal-feature-ring" /><span className="portal-feature-arabic">اقرأ</span><span className="portal-feature-star">✦</span>
              </div>
            </Link>
          )}

          <div className="portal-section-heading">
            <div><p>{t("yourSpace")}</p><h2>{t("appModulesTitle")}</h2></div>
            <button type="button" className="portal-see-all" onClick={() => setMenuOpen(true)}>{t("seeAll")} <span aria-hidden="true">→</span></button>
          </div>

          <section className="portal-course-grid" aria-label={t("appModulesTitle")}>
            {secondary.map((module) => (
              <Link key={module.id} className={`portal-module-card portal-module-card--${module.id}`} to={module.route}>
                <span className={`portal-module-symbol portal-module-symbol--${module.id}`} lang="ar" dir="rtl" aria-hidden="true">{moduleIcons[module.id]}</span>
                <span className="portal-module-copy">
                  <span className="portal-course-title">{t(module.titleKey)}</span>
                  <span className="portal-course-description">{t(module.descriptionKey)}</span>
                </span>
                <span className="portal-course-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </section>

          <aside className="portal-bottom-note">
            <span className="portal-bottom-note-icon" aria-hidden="true">✧</span>
            <span><strong>{t("appPrivacyTitle")}</strong><small>{t("appPrivacyDescription")}</small></span>
          </aside>
        </section>

        <nav className="portal-bottom-nav" aria-label={t("mobileNavigation")}>
          <Link to="/" className="portal-bottom-nav-item is-active" aria-current="page"><span aria-hidden="true">⌂</span><small>{t("home")}</small></Link>
          <Link to="/arabic/" className="portal-bottom-nav-item"><span aria-hidden="true">ا</span><small>{t("arabicNav")}</small></Link>
          <Link to="/names/" className="portal-bottom-nav-item"><span aria-hidden="true">ﷲ</span><small>{t("namesNav")}</small></Link>
          <button type="button" className="portal-bottom-nav-item" onClick={() => setMenuOpen(true)}><span aria-hidden="true">☷</span><small>{t("allSections")}</small></button>
        </nav>
      </div>
    </main>
  );
}
