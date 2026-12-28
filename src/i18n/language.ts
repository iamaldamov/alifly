export const LANGUAGE_STORAGE_KEY = "alifly-language";

export const supportedLanguages = ["ru", "en"] as const;

export type Language = (typeof supportedLanguages)[number];

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && supportedLanguages.includes(value as Language);
}

export function readSavedLanguage(storage?: Pick<Storage, "getItem">): Language {
  try {
    const source = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const saved = source?.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(saved) ? saved : "ru";
  } catch {
    return "ru";
  }
}

export function saveLanguage(language: Language, storage?: Pick<Storage, "setItem">): void {
  try {
    const destination = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    destination?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // The selected language still works for the current session when storage is unavailable.
  }
}
