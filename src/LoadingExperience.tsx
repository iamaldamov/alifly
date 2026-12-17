import { useEffect, useState } from "react";

const typedLines = [
  "بِسْمِ اللَّهِ",
  "اَلْعَرَبِيَّةُ لُغَةُ الْقُرْآنِ",
  "رَبِّ زِدْنِي عِلْمًا",
];

const tips = [
  { title: "Начинай с малого", body: "Даже несколько минут внимательной практики каждый день помогают двигаться вперёд." },
  { title: "Произноси и повторяй", body: "Произноси каждую новую букву вслух и не торопись переходить дальше." },
  { title: "Возвращайся к пройденному", body: "Короткое повторение помогает закрепить буквы и лучше узнавать их в словах." },
  { title: "Учись с намерением", body: "Изучай арабский постепенно, сохраняя искренность и терпение." },
];

export default function LoadingExperience() {
  const [typed, setTyped] = useState("");
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    let lineIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timeout = 0;

    const tick = () => {
      const line = typedLines[lineIndex];
      if (!deleting) {
        charIndex += 1;
        setTyped(Array.from(line).slice(0, charIndex).join(""));
        if (charIndex >= Array.from(line).length) {
          deleting = true;
          timeout = window.setTimeout(tick, 1500);
          return;
        }
      } else {
        charIndex -= 1;
        setTyped(Array.from(line).slice(0, charIndex).join(""));
        if (charIndex <= 0) {
          deleting = false;
          lineIndex = (lineIndex + 1) % typedLines.length;
        }
      }
      timeout = window.setTimeout(tick, deleting ? 38 : 115);
    };

    timeout = window.setTimeout(tick, 450);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % tips.length);
    }, 4200);
    return () => window.clearInterval(interval);
  }, []);

  const tip = tips[tipIndex];

  return (
    <main className="app-loading-editorial" aria-busy="true">
      <div className="loading-orb loading-orb-one" aria-hidden="true" />
      <div className="loading-orb loading-orb-two" aria-hidden="true" />
      <div className="loading-grain" aria-hidden="true" />
      <section className="loading-stage" aria-label="ALIFLY загружается">
        <header className="loading-topbar">
          <div className="loading-brand"><span className="loading-brand-mark">ا</span><span>ALIFLY</span></div>
          <span className="loading-edition">ARABIC · QURAN · KNOWLEDGE</span>
        </header>

        <div className="loading-center">
          <div className="loading-kicker"><span /> ПРОСТРАНСТВО ДЛЯ ЗНАНИЙ</div>
          <h1>Открой для себя<br /><em>арабский язык.</em></h1>
          <p className="loading-intro">От первых букв — к чтению слов и пониманию языка Корана.</p>

          <div className="loading-calligraphy" aria-live="polite">
            <span className="loading-calligraphy-label">СЛОВО ЗА СЛОВОМ</span>
            <div className="loading-typed-arabic" dir="rtl">{typed}<span className="loading-caret" aria-hidden="true" /></div>
            <span className="loading-calligraphy-rule" />
          </div>

          <article className="loading-ayah">
            <div className="loading-ayah-top"><span>АЯТ ДЛЯ РАЗМЫШЛЕНИЯ</span><span>٢٠:١١٤</span></div>
            <div className="loading-ayah-arabic" lang="ar" dir="rtl">رَبِّ زِدْنِي عِلْمًا</div>
            <p>«Господи, прибавь мне знания»</p>
            <span className="loading-ayah-source">СУРА «ТА ХА», 20:114</span>
          </article>

          <div className="loading-tip" aria-live="polite">
            <span className="loading-tip-icon">✳</span>
            <div key={tipIndex} className="loading-tip-copy">
              <span>НЕБОЛЬШОЙ СОВЕТ</span>
              <strong>{tip.title}</strong>
              <p>{tip.body}</p>
            </div>
          </div>
        </div>

        <footer className="loading-footer">
          <div className="loading-progress-meta"><span>ГОТОВИМ ВАШЕ ПРОСТРАНСТВО</span><span className="loading-pulse">ЗАГРУЗКА</span></div>
          <div className="loading-progress-track"><span /></div>
          <div className="loading-footer-bottom"><span>Учись в своём темпе. Каждый шаг имеет значение.</span><span className="loading-dots"><i /><i /><i /></span></div>
        </footer>
      </section>
    </main>
  );
}
