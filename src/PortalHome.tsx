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
          <span className="portal-header-note">ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА</span>
        </header>

        <section className="portal-intro" aria-labelledby="portal-title">
          <p className="portal-eyebrow">ПРОСТРАНСТВО ЗНАНИЙ</p>
          <h1 id="portal-title">Два направления.<br /><span>Одна платформа.</span></h1>
          <p className="portal-description">Выбери, чему хочешь уделить время сегодня.</p>
        </section>

        <section className="portal-course-grid" aria-label="Направления обучения">
          <button className="portal-course-card portal-course-card--arabic" type="button"
            onClick={() => navigate("/arabic/")} aria-label="Начать изучение арабского языка">
            <span className="portal-course-kicker">НАПРАВЛЕНИЕ 01</span>
            <span className="portal-course-arabic" lang="ar" dir="rtl">اَلْعَرَبِيَّةُ</span>
            <span className="portal-course-title">Арабский язык</span>
            <span className="portal-course-description">От первых букв до чтения слов, предложений и диалогов. Начни с нуля или выбери подходящий уровень.</span>
            <span className="portal-course-action">Открыть обучение <span aria-hidden="true">→</span></span>
          </button>

          <button className="portal-course-card portal-course-card--names" type="button"
            onClick={() => navigate("/names/")} aria-label="Начать изучение 99 имён Аллаха">
            <span className="portal-course-kicker">НАПРАВЛЕНИЕ 02</span>
            <span className="portal-course-arabic" lang="ar" dir="rtl">أَسْمَاءُ اللَّهِ الْحُسْنَى</span>
            <span className="portal-course-title">99 имён Аллаха</span>
            <span className="portal-course-description">Изучай значения прекрасных имён, запоминай их, проверяй себя и возвращайся к повторению.</span>
            <span className="portal-course-action">Открыть обучение <span aria-hidden="true">→</span></span>
          </button>
        </section>

        <footer className="portal-footer">
          <span>Бесплатное обучение</span><span aria-hidden="true">·</span>
          <span>Без рекламы</span><span aria-hidden="true">·</span><span>В своём темпе</span>
        </footer>
      </div>
    </main>
  );
}
