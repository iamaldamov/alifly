import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { auth } from "../lib/firebase-auth";
import { db } from "../lib/firebase-db";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut as firebaseSignOut } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "./AuthContext";

type CloudStatus = "idle" | "loading" | "pending" | "saving" | "saved" | "error";
type AuthMode = "signup" | "signin";
function getFirebaseAuthErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

const AUTH_PROMPT_KEY = "alifly-auth-prompt-dismissed";
const TELEGRAM_SUPPORT_URL = "https://t.me/tribute/app?startapp=g6Qg";

type AuthPanelProps = {
  cloudStatus: CloudStatus;
  onChangeLevel?: () => void;
  suppressInitialPrompt?: boolean;
  openOnMount?: boolean;
  forceOpen?: boolean;
  onClose?: () => void;
  presentation?: "modal" | "page";
};

export default function AuthPanel({
  cloudStatus,
  onChangeLevel,
  suppressInitialPrompt = false,
  openOnMount = false,
  forceOpen = false,
  onClose,
  presentation = "modal",
}: AuthPanelProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("signup");
  const [screen, setScreen] = useState<"choice" | "form">("choice");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (forceOpen) {
      setMode(user ? "signin" : "signup");
      setScreen(presentation === "page" && !user ? "choice" : "form");
      setIsOpen(true);
      return;
    }

    if (user) {
      setIsOpen(false);
      if (openOnMount) onClose?.();
      return;
    }

    if (openOnMount) {
      setMode("signin");
      setScreen(presentation === "page" ? "choice" : "form");
      setIsOpen(true);
      return;
    }

    if (suppressInitialPrompt) {
      setIsOpen(false);
      return;
    }

    try {
      if (localStorage.getItem(AUTH_PROMPT_KEY) !== "1") {
        setScreen(presentation === "page" ? "choice" : "form");
        setIsOpen(true);
      }
    } catch {
      setScreen(presentation === "page" ? "choice" : "form");
      setIsOpen(true);
    }
  }, [authLoading, user?.uid, suppressInitialPrompt, openOnMount, forceOpen, presentation]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) closePanel();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, busy, user?.uid]);

  const clearFeedback = () => {
    setMessage("");
    setError("");
  };

  const markPromptDismissed = () => {
    try { localStorage.setItem(AUTH_PROMPT_KEY, "1"); } catch { /* optional */ }
  };

  function closePanel() {
    setIsOpen(false);
    if (!user) markPromptDismissed();
    onClose?.();
  }

  const submitEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    if (password.length < 8) {
      setError("Пароль должен содержать не менее 8 символов.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
        await setDoc(doc(db, "users", credential.user.uid), {
          email: credential.user.email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });
        markPromptDismissed();
        setIsOpen(false);
        setMessage("");
        onClose?.();
      } else {
        await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
        markPromptDismissed();
        setIsOpen(false);
        setMessage("");
        onClose?.();
      }
    } catch (authError) {
      if (mode === "signup" && getFirebaseAuthErrorCode(authError) === "auth/email-already-in-use") {
        setMode("signin");
        setPassword("");
        setMessage("Эта почта уже зарегистрирована. Войди в аккаунт или воспользуйся восстановлением пароля.");
      } else {
        setError(authError instanceof Error ? authError.message : "Не удалось выполнить вход. Проверь почту и пароль.");
      }
    } finally {
      setBusy(false);
    }
  };

  const sendPasswordReset = async () => {
    clearFeedback();
    if (!email.trim()) {
      setError("Сначала введи адрес электронной почты.");
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setMessage("Ссылка для смены пароля отправлена на почту.");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Не удалось отправить ссылку.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    clearFeedback();
    setBusy(true);
    try {
      await firebaseSignOut(auth);
      markPromptDismissed();
      setIsOpen(false);
      onClose?.();
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Не удалось выйти из аккаунта.");
    } finally {
      setBusy(false);
    }
  };

  const page = isOpen ? (
    <main className="alifly-auth-screen" aria-label="ALIFLY — вход и регистрация">
      <div className="alifly-auth-shell">
        <header className="alifly-auth-brand">
          <span className="alifly-auth-brand-mark" aria-hidden="true">ا</span>
          <span>ALIFLY</span>
        </header>

        <section className="alifly-auth-hero">
          {user ? (
            <div className="alifly-auth-form-screen" key="account">
              <span className="alifly-auth-kicker">ТВОЙ АККАУНТ</span>
              <h1>С возвращением.</h1>
              <p className="alifly-auth-description">Твой прогресс и уроки привязаны к аккаунту ALIFLY.</p>
              <p className={cloudStatus === "error" ? "alifly-auth-error" : "alifly-auth-status"} role="status">
                {cloudStatus === "loading" ? "Загружаем твой прогресс…" : cloudStatus === "pending" || cloudStatus === "saving" ? "Сохраняем прогресс…" : cloudStatus === "error" ? "Не удалось синхронизировать прогресс. Проверь интернет." : cloudStatus === "saved" ? "Прогресс успешно сохранён." : "Аккаунт подключён."}
              </p>
              <p className="alifly-auth-email">{user.email || user.phoneNumber || "Аккаунт ALIFLY"}</p>
              {onChangeLevel && (
                <button className="alifly-auth-secondary" type="button" onClick={() => { closePanel(); onChangeLevel(); }} disabled={busy}>
                  Изменить уровень обучения
                </button>
              )}
              <button className="alifly-auth-primary" type="button" onClick={signOut} disabled={busy}>
                {busy ? "Подожди…" : "Выйти из аккаунта"}
              </button>
              {error && <p className="alifly-auth-error" role="alert">{error}</p>}
            </div>
          ) : screen === "choice" ? (
            <div className="alifly-auth-choice" key="choice">
              <span className="alifly-auth-kicker">АРАБСКИЙ · КОРАН · ЗНАНИЯ</span>
              <h1>Открой для себя<br /><em>арабский язык.</em></h1>
              <p className="alifly-auth-description">Учись читать и понимать арабский — спокойно, шаг за шагом.</p>
              <div className="alifly-auth-actions">
                <button className="alifly-auth-primary" type="button" onClick={() => { setMode("signin"); setScreen("form"); clearFeedback(); }}>
                  Войти по почте
                </button>
                <button className="alifly-auth-secondary" type="button" onClick={() => { setMode("signup"); setScreen("form"); clearFeedback(); }}>
                  Зарегистрироваться
                </button>
              </div>
              {onChangeLevel && (
                <button className="alifly-auth-text-action" type="button" onClick={() => { closePanel(); onChangeLevel(); }}>
                  Выбрать уровень обучения
                </button>
              )}
              <button className="alifly-auth-guest" type="button" onClick={closePanel}>
                Продолжить без аккаунта
              </button>
            </div>
          ) : (
            <div className="alifly-auth-form-screen" key={mode}>
              <button className="alifly-auth-back" type="button" onClick={() => { setScreen("choice"); clearFeedback(); }}>
                <span aria-hidden="true">←</span> Назад
              </button>
              <span className="alifly-auth-kicker">{mode === "signup" ? "СОЗДАЙ СВОЙ АККАУНТ" : "РАДЫ ТЕБЯ ВИДЕТЬ СНОВА"}</span>
              <h1>{mode === "signup" ? "Регистрация" : "Войти в ALIFLY"}</h1>
              <p className="alifly-auth-description">
                {mode === "signup" ? "Сохраняй уроки и продолжай обучение с любого устройства." : "Введи почту и пароль, чтобы продолжить обучение."}
              </p>
              <form className="alifly-auth-form" onSubmit={submitEmailAuth}>
                <label htmlFor="auth-email">Электронная почта</label>
                <input id="auth-email" type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
                <label htmlFor="auth-password">Пароль</label>
                <input id="auth-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} placeholder="Не менее 8 символов" value={password} onChange={(event) => setPassword(event.target.value)} required />
                <button className="alifly-auth-primary" type="submit" disabled={busy}>
                  {busy ? "Подожди…" : mode === "signup" ? "Создать аккаунт" : "Войти"}
                </button>
              </form>
              {mode === "signin" && (
                <button className="alifly-auth-text-action" type="button" onClick={sendPasswordReset} disabled={busy}>
                  Забыли пароль?
                </button>
              )}
              <button className="alifly-auth-text-action" type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); clearFeedback(); }}>
                {mode === "signup" ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Зарегистрироваться"}
              </button>
              {message && <p className="alifly-auth-status" role="status">{message}</p>}
              {error && <p className="alifly-auth-error" role="alert">{error}</p>}
            </div>
          )}
        </section>

        <footer className="alifly-auth-footer">
          <span>Бесплатно. Без рекламы.</span>
        </footer>
      </div>
    </main>
  ) : null;

  const modal = isOpen ? (
    <div className="auth-backdrop" onClick={closePanel}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(event) => event.stopPropagation()}>
        <button className="auth-close" type="button" onClick={closePanel} aria-label="Закрыть">×</button>

        {user ? (
          <>
            <span className="auth-kicker">ТВОЙ АККАУНТ</span>
            <h2 id="auth-title">Аккаунт ALIFLY</h2>
            <p className="auth-description">Твой прогресс и уроки привязаны к аккаунту.</p>
            
            <p className={cloudStatus === "error" ? "auth-error" : "auth-message"} role="status">
              {cloudStatus === "loading" ? "Загружаем твой прогресс…" : cloudStatus === "pending" || cloudStatus === "saving" ? "Сохраняем прогресс…" : cloudStatus === "error" ? "Не удалось синхронизировать прогресс. Проверь интернет." : cloudStatus === "saved" ? "Прогресс успешно сохранён в аккаунте." : "Аккаунт подключён."}
            </p>
            <p className="auth-user-email">{user.email || user.phoneNumber || "Аккаунт ALIFLY"}</p>
            {onChangeLevel && (
              <button
                className="auth-reset-button"
                type="button"
                onClick={() => { closePanel(); onChangeLevel(); }}
                disabled={busy}
              >
                Изменить уровень обучения
              </button>
            )}
            {onChangeLevel && (
              <button className="auth-reset-button" type="button" onClick={() => { closePanel(); onChangeLevel(); }} disabled={busy}>
                Изменить уровень обучения
              </button>
            )}
            <button className="auth-submit" type="button" onClick={signOut} disabled={busy}>{busy ? "Подожди…" : "Выйти из аккаунта"}</button>
          </>
        ) : (
          <>
            <span className="auth-kicker">ALIFLY · ТВОИ ЗНАНИЯ</span>
            <h2 id="auth-title">{mode === "signup" ? "Начни свой путь в ALIFLY" : "С возвращением"}</h2>
            <p className="auth-description">Создай аккаунт, чтобы сохранять уроки и продолжать обучение с любого устройства.</p>

            

            <div className="auth-mode-switch" role="group" aria-label="Выбор действия">
              <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); clearFeedback(); }}>Регистрация</button>
              <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); clearFeedback(); }}>Войти</button>
            </div>
            <form className="auth-form" onSubmit={submitEmailAuth}>
              <label htmlFor="auth-email">Электронная почта</label>
              <input id="auth-email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label htmlFor="auth-password">Пароль</label>
              <input id="auth-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} placeholder="Не менее 8 символов" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Подожди…" : mode === "signup" ? "Создать аккаунт" : "Войти в ALIFLY"}</button>
            </form>
            {mode === "signin" && <button className="auth-reset-button" type="button" onClick={sendPasswordReset} disabled={busy}>Забыли пароль? Отправить ссылку</button>}
            <p className="auth-privacy">Пароль безопасно хранится в Firebase Authentication. ALIFLY не видит и не сохраняет его в открытом виде.</p>
          </>
        )}

        {message && <p className="auth-message" role="status">{message}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        {!user && (
          <a className="auth-support-button" href={TELEGRAM_SUPPORT_URL} target="_blank" rel="noopener noreferrer" aria-label="Открыть страницу поддержки ALIFLY в Telegram">
            Поддержать ALIFLY в Telegram <span aria-hidden="true">↗</span>
          </a>
        )}
      </section>
    </div>
  ) : null;

  if (presentation === "page") return page ? createPortal(page, document.body) : null;
  return modal ? createPortal(modal, document.body) : null;
}
