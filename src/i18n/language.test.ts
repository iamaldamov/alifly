import { describe, expect, it } from "vitest";
import { isLanguage, readSavedLanguage, saveLanguage } from "./language";
import { translate } from "./translations";

describe("ALIFLY language preferences", () => {
  it("supports only languages with complete interface dictionaries", () => {
    expect(isLanguage("ru")).toBe(true);
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("ar")).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });

  it("defaults to Russian and safely reads a saved language", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    expect(readSavedLanguage(storage)).toBe("ru");
    storage.setItem("alifly-language", "en");
    expect(readSavedLanguage(storage)).toBe("en");
    storage.setItem("alifly-language", "ar");
    expect(readSavedLanguage(storage)).toBe("ru");
  });

  it("falls back to Russian when a browser blocks local storage", () => {
    expect(readSavedLanguage({
      getItem: () => { throw new Error("storage unavailable"); },
    })).toBe("ru");
  });

  it("saves the selected language without making storage mandatory", () => {
    const values = new Map<string, string>();
    saveLanguage("en", {
      setItem: (key, value) => values.set(key, value),
    });
    expect(values.get("alifly-language")).toBe("en");
    expect(() => saveLanguage("ru", {
      setItem: () => { throw new Error("storage unavailable"); },
    })).not.toThrow();
  });

  it("returns reviewed interface copy for both supported languages", () => {
    expect(translate("ru", "portalTitle")).toBe("Что будем изучать?");
    expect(translate("en", "portalTitle")).toBe("What would you like to learn?");
    expect(translate("en", "contentRussianNotice")).toContain("currently in Russian");
    expect(translate("en", "signInByEmail")).toBe("Sign in with email");
    expect(translate("en", "emailAlreadyRegistered")).toContain("already registered");
    expect(translate("en", "placementChooseTitle")).toBe("Where should we start?");
    expect(translate("en", "placementDiagnosticLanguageNote")).toContain("available in Russian only");
    expect(translate("ru", "placementDiagnosticLanguageNote")).toContain("на русском языке");
    expect(translate("en", "wordGameMiniQuiz")).toBe("Quick quiz");
    expect(translate("en", "wordGameBuildPhrase")).toBe("Build a phrase");
    expect(translate("en", "wordGameCheckPair")).toBe("Check pair");
  });
});
