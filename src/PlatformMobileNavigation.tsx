import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "./i18n/LanguageProvider";
import { platformModules } from "./platform/modules";
import "./platform-mobile-navigation.css";

export default function PlatformMobileNavigation() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = document.getElementById("platform-mobile-menu");
    const focusableItems = () => Array.from(
      panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
    ).filter((element) => element.getClientRects().length > 0);

    focusableItems()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusableItems();
      if (!items.length) {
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
      triggerRef.current?.focus();
    };
  }, [menuOpen]);

  const route = pathname.replace(/\/+$/, "") || "/";
  const isHome = route === "/";
  const isArabic = route === "/arabic" || route.startsWith("/arabic/")
    || route === "/lessons" || route.startsWith("/lessons/");
  const isNames = route === "/names" || route.startsWith("/names/");
  const isLogin = route === "/login";
  const isMoreActive = !isHome && !isArabic && !isNames;

  if (isHome || isArabic || isLogin) return null;

  return (
    <>
      <nav className="platform-mobile-nav" aria-label={t("mobileNavigation")}>
        <Link to="/" className="platform-mobile-nav-item">
          <span aria-hidden="true">⌂</span><small>{t("home")}</small>
        </Link>
        <Link to="/arabic/" className="platform-mobile-nav-item">
          <span aria-hidden="true">ا</span><small>{t("arabicNav")}</small>
        </Link>
        <Link to="/names/" className={"platform-mobile-nav-item" + (isNames ? " is-active" : "")}
          aria-current={isNames ? "page" : undefined}>
          <span aria-hidden="true">ﷲ</span><small>{t("namesNav")}</small>
        </Link>
        <button ref={triggerRef} type="button"
          className={"platform-mobile-nav-item" + (isMoreActive ? " is-active" : "")}
          aria-label={t("allSections")} aria-expanded={menuOpen}
          aria-controls="platform-mobile-menu" onClick={() => setMenuOpen((open) => !open)}>
          <span aria-hidden="true">···</span><small>{t("allSections")}</small>
        </button>
      </nav>

      {menuOpen && (
        <div className="platform-mobile-menu-backdrop" role="dialog" aria-modal="true"
          aria-label={t("mainNavigation")} onClick={() => setMenuOpen(false)}>
          <div id="platform-mobile-menu" className="platform-mobile-menu"
            onClick={(event) => event.stopPropagation()}>
            <div className="platform-mobile-menu-handle" aria-hidden="true" />
            <div className="platform-mobile-menu-heading">
              <span className="platform-mobile-menu-mark" aria-hidden="true">أ</span>
              <div><strong>ALIFLY</strong><small>{t("appMenuCaption")}</small></div>
              <button type="button" className="platform-mobile-menu-close"
                onClick={() => setMenuOpen(false)} aria-label={t("close")}>×</button>
            </div>
            <nav aria-label={t("mainNavigation")}>
              {platformModules.map((module) => (
                <Link key={module.id} to={module.route}
                  className="platform-mobile-menu-link" onClick={() => setMenuOpen(false)}>
                  <span className="platform-mobile-menu-icon" aria-hidden="true">{module.symbol}</span>
                  <span><strong>{t(module.titleKey)}</strong><small>{t(module.descriptionKey)}</small></span>
                  <span className="platform-mobile-menu-arrow" aria-hidden="true">›</span>
                </Link>
              ))}
            </nav>
            <p className="platform-mobile-menu-footnote">{t("portalFooter")}</p>
          </div>
        </div>
      )}
    </>
  );
}
