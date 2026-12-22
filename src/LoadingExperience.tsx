export default function LoadingExperience() {
  return (
    <main className="alifly-auth-screen alifly-loading-screen" aria-busy="true">
      <div className="alifly-auth-shell alifly-loading-shell">
        <header className="alifly-auth-brand">
          <span className="alifly-auth-brand-mark" aria-hidden="true">ا</span>
          <span>ALIFLY</span>
        </header>

        <section className="alifly-loading-center" aria-label="Загрузка приложения">
          <div className="loading-illustration" aria-hidden="true">
            <span className="loading-sparkle loading-sparkle-one">✦</span>
            <span className="loading-sparkle loading-sparkle-two">✧</span>
            <span className="loading-sparkle loading-sparkle-three">✦</span>
            <svg viewBox="0 0 360 270">
              <ellipse cx="180" cy="232" rx="122" ry="13" fill="#dcebe1" />

              <g className="loading-letter-card loading-letter-card-one">
                <rect x="48" y="75" width="56" height="62" rx="15" fill="#e1f2dc" />
                <text className="loading-floating-letter" x="76" y="120" textAnchor="middle">ا</text>
              </g>
              <g className="loading-letter-card loading-letter-card-two">
                <rect x="255" y="65" width="58" height="64" rx="15" fill="#e4effb" />
                <text className="loading-floating-letter loading-floating-letter-blue" x="284" y="111" textAnchor="middle">ب</text>
              </g>
              <g className="loading-letter-card loading-letter-card-three">
                <rect x="271" y="164" width="42" height="44" rx="12" fill="#fff0d9" />
                <text className="loading-floating-letter loading-floating-letter-gold" x="292" y="197" textAnchor="middle">ت</text>
              </g>

              <g className="loading-book">
                <path d="M58 144 Q113 119 177 149 L177 222 Q116 194 58 215 Z" fill="#357b50" />
                <path d="M183 149 Q247 119 302 144 L302 215 Q244 194 183 222 Z" fill="#286b45" />
                <path d="M65 139 Q120 118 176 147 L176 211 Q120 185 65 205 Z" fill="#fffef8" stroke="#dbe8dc" strokeWidth="2" />
                <path d="M184 147 Q240 118 295 139 L295 205 Q240 185 184 211 Z" fill="#fffdf3" stroke="#dbe8dc" strokeWidth="2" />
                <g className="loading-book-left-page">
                  <path d="M86 159 Q124 145 156 162 M86 172 Q124 158 156 175 M88 185 Q122 174 151 188" fill="none" stroke="#9bbba0" strokeWidth="3" strokeLinecap="round" />
                  <path d="M91 196 Q120 188 144 198" fill="none" stroke="#d1dfd1" strokeWidth="3" strokeLinecap="round" />
                </g>
                <g className="loading-book-right-page">
                  <path d="M204 162 Q239 145 274 159 M204 175 Q239 158 274 172 M209 188 Q240 174 269 185" fill="none" stroke="#9bbba0" strokeWidth="3" strokeLinecap="round" />
                  <path d="M216 198 Q242 188 264 196" fill="none" stroke="#d1dfd1" strokeWidth="3" strokeLinecap="round" />
                </g>
                <path d="M180 148 L180 222" stroke="#b6cdb9" strokeWidth="3" strokeLinecap="round" />
                <path d="M179 148 L190 145 L190 207 L181 219 Z" fill="#e8b65b" />
              </g>

              <g className="loading-pen">
                <path d="M247 116 L259 128 L224 165 L212 169 L216 156 Z" fill="#e6ad4d" stroke="#c58b31" strokeWidth="2" />
                <path d="M247 116 L253 110 Q258 105 263 111 L265 113 Q269 118 264 123 L259 128 Z" fill="#6c9d75" />
                <path d="M212 169 L216 156 L224 165 Z" fill="#4d654f" />
              </g>
            </svg>
          </div>
          <span className="alifly-auth-kicker">УЧИМСЯ ВМЕСТЕ</span>
          <h1>Готовим твой урок…</h1>
          <p>Открываем учебные материалы и готовим задания по арабскому.</p>
        </section>

        <footer className="alifly-loading-footer">
          <span>ЗАГРУЖАЕМ ALIFLY</span>
          <div className="alifly-loading-track"><span /></div>
          <span className="alifly-loading-caption">Ещё немного — и продолжим учиться.</span>
        </footer>
      </div>
    </main>
  );
}
