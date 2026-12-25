import { useNavigate } from "react-router-dom";
import "./names-portal.css";

const NAMES_APP_URL = "https://iamaldamov.github.io/99-names-of-allah/";

export default function NamesPortal() {
  const navigate = useNavigate();
  return (
    <main className="names-portal">
      <header className="names-portal-header">
        <button className="names-portal-back" type="button" onClick={() => navigate("/")}>
          <span aria-hidden="true">←</span> Все направления
        </button>
        <div className="names-portal-heading">
          <span className="names-portal-brand">ALIFLY</span><span className="names-portal-divider" aria-hidden="true">/</span><span>99 имён Аллаха</span>
        </div>
        <a className="names-portal-open" href={NAMES_APP_URL} target="_blank" rel="noopener noreferrer">Открыть отдельно <span aria-hidden="true">↗</span></a>
      </header>
      <section className="names-portal-frame" aria-label="Курс 99 имён Аллаха">
        <iframe className="names-portal-iframe" src={NAMES_APP_URL}
          title="Обучение 99 прекрасным именам Аллаха" loading="eager"
          referrerPolicy="strict-origin-when-cross-origin" allow="clipboard-read; clipboard-write" />
      </section>
    </main>
  );
}
