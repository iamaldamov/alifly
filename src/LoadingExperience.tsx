export default function LoadingExperience() {
  return (
    <main className="alifly-auth-screen alifly-loading-screen" aria-busy="true">
      <div className="alifly-auth-shell alifly-loading-shell">
        <header className="alifly-auth-brand">
          <span className="alifly-auth-brand-mark" aria-hidden="true">ا</span>
          <span>ALIFLY</span>
        </header>

        <section className="alifly-loading-center">
          <span className="alifly-auth-kicker">ПРОСТРАНСТВО ДЛЯ ЗНАНИЙ</span>
          <h1>Открой для себя<br /><em>арабский язык.</em></h1>
          <p>Первые буквы, первые слова и путь к чтению.</p>
          <div className="alifly-loading-arabic" lang="ar" dir="rtl">رَبِّ زِدْنِي عِلْمًا</div>
          <span className="alifly-loading-translation">«Господи, прибавь мне знания» · 20:114</span>
        </section>

        <footer className="alifly-loading-footer">
          <span>ГОТОВИМ ALIFLY</span>
          <div className="alifly-loading-track"><span /></div>
          <span className="alifly-loading-caption">Учись в своём темпе. Каждый шаг имеет значение.</span>
        </footer>
      </div>
    </main>
  );
}
