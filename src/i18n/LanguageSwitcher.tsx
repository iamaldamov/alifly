import "./language-switcher.css";
import { useLanguage } from "./LanguageProvider";

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  const closeMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
  };

  return (
    <details className="alifly-language-switcher">
      <summary aria-label={t("language")} title={t("language")}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      </summary>
      <div className="alifly-language-menu" role="group" aria-label={t("language")}>
        <button type="button" aria-pressed={language === "ru"} onClick={(event) => { setLanguage("ru"); closeMenu(event); }}>
          Русский {language === "ru" && <span aria-hidden="true">✓</span>}
        </button>
        <button type="button" aria-pressed={language === "en"} onClick={(event) => { setLanguage("en"); closeMenu(event); }}>
          English {language === "en" && <span aria-hidden="true">✓</span>}
        </button>
      </div>
    </details>
  );
}
