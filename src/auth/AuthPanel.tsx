import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { auth } from "../lib/firebase-auth";
import { db } from "../lib/firebase-db";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut as firebaseSignOut } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "./AuthContext";
import { useLanguage } from "../i18n/LanguageProvider";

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
  const { t } = useLanguage();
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

  const getAuthErrorMessage = (authError: unknown) => {
    const code = getFirebaseAuthErrorCode(authError);
    switch (code) {
      case "auth/weak-password":
        return t("passwordTooShort");
      case "auth/invalid-email":
        return t("invalidEmail");
      case "auth/network-request-failed":
        return t("networkError");
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return t("invalidCredentials");
      default:
        return t("genericAuthError");
    }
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
      setError(t("passwordTooShort"));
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
        setMessage(t("emailAlreadyRegistered"));
      } else {
        setError(getAuthErrorMessage(authError));
      }
    } finally {
      setBusy(false);
    }
  };

  const sendPasswordReset = async () => {
    clearFeedback();
    if (!email.trim()) {
      setError(t("enterEmailFirst"));
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setMessage(t("resetSent"));
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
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
      setError(getAuthErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  };

  const page = isOpen ? (
    <main className="alifly-auth-screen" aria-label={t("authScreenLabel")}>
      <div className="alifly-auth-shell">
        <header className="alifly-auth-brand">
          <span className="alifly-auth-brand-mark" aria-hidden="true">ا</span>
          <span>ALIFLY</span>
        </header>

        <section className="alifly-auth-hero">
          {user ? (
            <div className="alifly-auth-form-screen" key="account">
              <span className="alifly-auth-kicker">{t("accountKicker")}</span>
              <h1>{t("welcomeBack")}</h1>
              <p className="alifly-auth-description">{t("accountDescription")}</p>
              <p className={cloudStatus === "error" ? "alifly-auth-error" : "alifly-auth-status"} role="status">
                {cloudStatus === "loading" ? t("loadingProgress") : cloudStatus === "pending" || cloudStatus === "saving" ? t("savingProgress") : cloudStatus === "error" ? t("syncError") : cloudStatus === "saved" ? t("savedProgress") : t("accountConnected")}
              </p>
              <p className="alifly-auth-email">{user.email || user.phoneNumber || t("accountLabel")}</p>
              {onChangeLevel && (
                <button className="alifly-auth-secondary" type="button" onClick={() => { closePanel(); onChangeLevel(); }} disabled={busy}>
                  {t("changeLearningLevel")}
                </button>
              )}
              <button className="alifly-auth-primary" type="button" onClick={signOut} disabled={busy}>
                {busy ? t("pleaseWait") : t("signOut")}
              </button>
              {error && <p className="alifly-auth-error" role="alert">{error}</p>}
            </div>
          ) : screen === "choice" ? (
            <div className="alifly-auth-choice" key="choice">
              <span className="alifly-auth-kicker">{t("authTagline")}</span>
              <h1>{t("authHeadlineTop")}<br /><em>{t("authHeadlineBottom")}</em></h1>
              <p className="alifly-auth-description">{t("authDescription")}</p>
              <div className="alifly-auth-actions">
                <button className="alifly-auth-primary" type="button" onClick={() => { setMode("signin"); setScreen("form"); clearFeedback(); }}>
                  {t("signInByEmail")}
                </button>
                <button className="alifly-auth-secondary" type="button" onClick={() => { setMode("signup"); setScreen("form"); clearFeedback(); }}>
                  {t("register")}
                </button>
              </div>
              {onChangeLevel && (
                <button className="alifly-auth-text-action" type="button" onClick={() => { closePanel(); onChangeLevel(); }}>
                  {t("chooseLearningLevel")}
                </button>
              )}
              <button className="alifly-auth-guest" type="button" onClick={closePanel}>
                {t("continueWithoutAccount")}
              </button>
            </div>
          ) : (
            <div className="alifly-auth-form-screen" key={mode}>
              <button className="alifly-auth-back" type="button" onClick={() => { setScreen("choice"); clearFeedback(); }}>
                <span aria-hidden="true">←</span> {t("back")}
              </button>
              <span className="alifly-auth-kicker">{mode === "signup" ? t("signupKicker") : t("signinKicker")}</span>
              <h1>{mode === "signup" ? t("signupTitle") : t("signinTitle")}</h1>
              <p className="alifly-auth-description">
                {mode === "signup" ? t("signupDescription") : t("signinDescription")}
              </p>
              <form className="alifly-auth-form" onSubmit={submitEmailAuth}>
                <label htmlFor="auth-email">{t("email")}</label>
                <input id="auth-email" type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
                <label htmlFor="auth-password">{t("password")}</label>
                <input id="auth-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} placeholder={t("passwordPlaceholder")} value={password} onChange={(event) => setPassword(event.target.value)} required />
                <button className="alifly-auth-primary" type="submit" disabled={busy}>
                  {busy ? t("pleaseWait") : mode === "signup" ? t("createAccount") : t("signIn")}
                </button>
              </form>
              {mode === "signin" && (
                <button className="alifly-auth-text-action" type="button" onClick={sendPasswordReset} disabled={busy}>
                  {t("forgotPassword")}
                </button>
              )}
              <button className="alifly-auth-text-action" type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); clearFeedback(); }}>
                {mode === "signup" ? t("alreadyHaveAccount") : t("noAccount")}
              </button>
              {message && <p className="alifly-auth-status" role="status">{message}</p>}
              {error && <p className="alifly-auth-error" role="alert">{error}</p>}
            </div>
          )}
        </section>

        <footer className="alifly-auth-footer">
          <span>{t("authFooter")}</span>
        </footer>
      </div>
    </main>
  ) : null;

  const modal = isOpen ? (
    <div className="auth-backdrop" onClick={closePanel}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(event) => event.stopPropagation()}>
        <button className="auth-close" type="button" onClick={closePanel} aria-label={t("close")}>×</button>

        {user ? (
          <>
            <span className="auth-kicker">{t("accountKicker")}</span>
            <h2 id="auth-title">{t("modalAccountTitle")}</h2>
            <p className="auth-description">{t("modalAccountDescription")}</p>
            
            <p className={cloudStatus === "error" ? "auth-error" : "auth-message"} role="status">
              {cloudStatus === "loading" ? t("loadingProgress") : cloudStatus === "pending" || cloudStatus === "saving" ? t("savingProgress") : cloudStatus === "error" ? t("syncError") : cloudStatus === "saved" ? t("savedProgress") : t("accountConnected")}
            </p>
            <p className="auth-user-email">{user.email || user.phoneNumber || t("accountLabel")}</p>
            {onChangeLevel && (
              <button
                className="auth-reset-button"
                type="button"
                onClick={() => { closePanel(); onChangeLevel(); }}
                disabled={busy}
              >
                {t("changeLearningLevel")}
              </button>
            )}
            <button className="auth-submit" type="button" onClick={signOut} disabled={busy}>{busy ? t("pleaseWait") : t("signOut")}</button>
          </>
        ) : (
          <>
            <span className="auth-kicker">{t("modalAuthTagline")}</span>
            <h2 id="auth-title">{mode === "signup" ? t("modalSignupTitle") : t("modalSigninTitle")}</h2>
            <p className="auth-description">{t("modalAuthDescription")}</p>

            

            <div className="auth-mode-switch" role="group" aria-label={t("authActionLabel")}>
              <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); clearFeedback(); }}>{t("register")}</button>
              <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); clearFeedback(); }}>{t("signIn")}</button>
            </div>
            <form className="auth-form" onSubmit={submitEmailAuth}>
              <label htmlFor="auth-email">{t("email")}</label>
              <input id="auth-email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label htmlFor="auth-password">{t("password")}</label>
              <input id="auth-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} placeholder={t("passwordPlaceholder")} value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? t("pleaseWait") : mode === "signup" ? t("createAccount") : t("signinTitle")}</button>
            </form>
            {mode === "signin" && <button className="auth-reset-button" type="button" onClick={sendPasswordReset} disabled={busy}>{t("forgotPassword")}</button>}
            <p className="auth-privacy">{t("privacyNote")}</p>
          </>
        )}

        {message && <p className="auth-message" role="status">{message}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        {!user && (
          <a className="auth-support-button" href={TELEGRAM_SUPPORT_URL} target="_blank" rel="noopener noreferrer" aria-label={t("supportTelegram")}>
            {t("supportTelegram")} <span aria-hidden="true">↗</span>
          </a>
        )}
      </section>
    </div>
  ) : null;

  if (presentation === "page") return page ? createPortal(page, document.body) : null;
  return modal ? createPortal(modal, document.body) : null;
}
