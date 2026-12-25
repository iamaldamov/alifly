import { useNavigate } from "react-router-dom";
import "./portal-home.css";

export default function PortalHome() {
  const navigate = useNavigate();

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <a className="portal-brand" href={import.meta.env.BASE_URL} aria-label="ALIFLY — главная">
            <span className="portal-brand-mark" aria-hidden="true">أ</span>
            <span>ALIFLY</span>
          </a>
        </header>

        <section className="portal-main" aria-labelledby="portal-title">
          <div className="portal-intro">
            <p className="portal-eyebrow">ALIFLY · ОБУЧЕНИЕ</p>
            <h1 id="portal-title">Что будем изучать?</h1>
            <p className="portal-description">Выбери одно из двух направлений.</p>
          </div>

          <section className="portal-course-grid" aria-label="Направления обучения">
            <button className="portal-course-card portal-course-card--arabic" type="button"
              onClick={() => navigate("/arabic/")} aria-label="Начать изучение арабского языка">
              <span className="portal-course-symbol" lang="ar" dir="rtl" aria-hidden="true">ا</span>
              <span className="portal-course-copy">
                <span className="portal-course-title">Арабский язык</span>
                <span className="portal-course-description">Изучение с нуля и практика</span>
              </span>
              <span className="portal-course-arrow" aria-hidden="true">→</span>
            </button>

            <button className="portal-course-card portal-course-card--names" type="button"
              onClick={() => navigate("/names/")} aria-label="Начать изучение 99 имён Аллаха">
              <span className="portal-course-symbol portal-course-symbol--names" lang="ar" dir="rtl" aria-hidden="true">ﷲ</span>
              <span className="portal-course-copy">
                <span className="portal-course-title">99 имён Аллаха</span>
                <span className="portal-course-description">Значения, запоминание и повторение</span>
              </span>
              <span className="portal-course-arrow" aria-hidden="true">→</span>
            </button>
          </section>
        </section>

        <footer className="portal-footer">Бесплатно · Без рекламы</footer>
      </div>
    </main>
  );
}
