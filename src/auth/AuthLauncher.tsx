import { lazy, Suspense, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { useLanguage } from "../i18n/LanguageProvider";

const AuthPanel = lazy(() => import("./AuthPanel"));
const AUTH_PROMPT_KEY = "alifly-auth-prompt-dismissed";

type CloudStatus = "idle" | "loading" | "pending" | "saving" | "saved" | "error";

type Props = {
  cloudStatus: CloudStatus;
  onChangeLevel?: () => void;
  suppressInitialPrompt?: boolean;
  openOnMount?: boolean;
  onClose?: () => void;
};

function PersonIcon() {
  return (
    <svg className="profile-person-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.8 20c.55-3.45 3.35-5.4 7.2-5.4s6.65 1.95 7.2 5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function AuthLauncher({
  cloudStatus,
  onChangeLevel,
  suppressInitialPrompt = false,
  openOnMount = false,
  onClose,
}: Props) {
  const { t } = useLanguage();
  const { user, isLoading: authLoading } = useAuth();
  const [panelMounted, setPanelMounted] = useState(openOnMount);
  const [forceOpen, setForceOpen] = useState(false);

  useEffect(() => {
    if (openOnMount) {
      setPanelMounted(true);
      return;
    }
    if (authLoading || user || suppressInitialPrompt) return;

    try {
      if (localStorage.getItem(AUTH_PROMPT_KEY) !== "1") setPanelMounted(true);
    } catch {
      setPanelMounted(true);
    }
  }, [authLoading, user?.uid, suppressInitialPrompt, openOnMount]);

  const openPanel = () => {
    setForceOpen(true);
    setPanelMounted(true);
  };

  const closePanel = () => {
    setPanelMounted(false);
    setForceOpen(false);
    onClose?.();
  };

  return (
    <div className="auth-control">
      <button
        className="profile-avatar-button"
        type="button"
        onClick={openPanel}
        aria-label={user ? t("openAccount") : t("openRegistration")}
        aria-haspopup="dialog"
        title={t("profile")}
      >
        <PersonIcon />
      </button>
      <Suspense fallback={null}>
        {panelMounted && (
          <AuthPanel
            cloudStatus={cloudStatus}
            onChangeLevel={onChangeLevel}
            suppressInitialPrompt={suppressInitialPrompt}
            openOnMount={openOnMount}
            forceOpen={forceOpen}
            presentation="page"
            onClose={closePanel}
          />
        )}
      </Suspense>
    </div>
  );
}
