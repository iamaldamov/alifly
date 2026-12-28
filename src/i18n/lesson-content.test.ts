import { describe, expect, it } from "vitest";
import { arabicReadingLessons } from "../data/arabic-reading-lessons";
import { arabicSentenceLessons } from "../data/arabic-sentence-lessons";
import { WORDS } from "../data/arabic-vocabulary";
import {
  ENGLISH_LETTERS,
  getEnglishPhraseTranslation,
  getEnglishWord,
  localizeLessonContent,
  type LocalizableLesson,
} from "./lesson-content";

const CYRILLIC = /[\u0400-\u04FF]/;

function expectEnglishLesson(lesson: LocalizableLesson) {
  expect(lesson.title).not.toMatch(CYRILLIC);
  expect(lesson.goal).not.toMatch(CYRILLIC);
  lesson.letters.forEach((letter) => {
    expect(letter.name).not.toMatch(CYRILLIC);
    expect(letter.note ?? "").not.toMatch(CYRILLIC);
  });
  lesson.studyCards?.forEach((card) => {
    expect(card.transliteration).not.toMatch(CYRILLIC);
    expect(card.translation).not.toMatch(CYRILLIC);
    expect(card.note ?? "").not.toMatch(CYRILLIC);
    expect(card.recallCue ?? "").not.toMatch(CYRILLIC);
  });
  lesson.questions.forEach((question) => {
    expect(question.prompt).not.toMatch(CYRILLIC);
    expect(question.correct).not.toMatch(CYRILLIC);
    expect(question.explanation).not.toMatch(CYRILLIC);
    question.options.forEach((option) => expect(option).not.toMatch(CYRILLIC));
  });
}

describe("English Arabic-learning content", () => {
  it("provides an English name and note for all 28 Arabic letters", () => {
    expect(Object.keys(ENGLISH_LETTERS)).toHaveLength(28);
    expect(ENGLISH_LETTERS["ث"].name).toContain("thāʾ");
    expect(ENGLISH_LETTERS["ع"].note).toContain("pharyngeal");
    expect(ENGLISH_LETTERS["ق"].name).toContain("qāf");
  });

  it("localizes all five advanced reading lessons and keeps Arabic examples unchanged", () => {
    for (const source of arabicReadingLessons) {
      const originalArabic = source.letters.map((letter) => letter.character);
      const lesson = localizeLessonContent(source, "en");
      expectEnglishLesson(lesson);
      expect(lesson.letters.map((letter) => letter.character)).toEqual(originalArabic);
      expect(lesson.questions.length).toBe(source.questions.length);
    }
    expect(localizeLessonContent(arabicReadingLessons[0], "en").title).toBe("Joining letters: your first word");
  });

  it("translates all twelve beginner vocabulary entries", () => {
    expect(WORDS).toHaveLength(12);
    for (const word of WORDS) {
      const english = getEnglishWord(word.arabic);
      expect(english, word.arabic).toBeDefined();
      expect(english?.translation).not.toMatch(CYRILLIC);
      expect(english?.transliteration).not.toMatch(CYRILLIC);
    }
    expect(getEnglishWord("كِتَاب")?.translation).toBe("book");
    expect(getEnglishWord("خُبْز")?.translation).toBe("bread");
  });

  it("translates vocabulary distractors from the whole word bank, not only the current lesson cards", () => {
    const first = WORDS[0];
    const source: LocalizableLesson = {
      id: 35,
      title: "Книга",
      goal: "Изучи слово.",
      letters: [],
      studyCards: [{
        arabic: first.arabic,
        transliteration: first.transliteration,
        translation: first.translation,
      }],
      questions: [{
        prompt: "Как читается это слово?",
        options: WORDS.map((word) => word.transliteration),
        correct: first.transliteration,
        explanation: "Русское пояснение.",
        stimulus: first.arabic,
        stimulusLang: "ar",
        stimulusDir: "rtl",
        optionsLang: "ru",
        optionsDir: "ltr",
      }, {
        prompt: "Что означает это слово?",
        options: WORDS.map((word) => word.translation),
        correct: first.translation,
        explanation: "Русское пояснение.",
        stimulus: first.arabic,
        stimulusLang: "ar",
        stimulusDir: "rtl",
        optionsLang: "ru",
        optionsDir: "ltr",
      }],
    };

    const lesson = localizeLessonContent(source, "en");
    expectEnglishLesson(lesson);
    const translatedReadings = new Set(WORDS.map((word) => getEnglishWord(word.arabic)?.transliteration));
    const translatedMeanings = new Set(WORDS.map((word) => getEnglishWord(word.arabic)?.translation));
    expect(lesson.questions[0].options.every((option) => translatedReadings.has(option))).toBe(true);
    expect(lesson.questions[1].options.every((option) => translatedMeanings.has(option))).toBe(true);
    expect(lesson.studyCards?.[0].arabic).toBe(first.arabic);
    expect(lesson.studyCards?.[0].translation).toBe("book");
  });

  it("localizes both first-sentence lessons without changing their Arabic strings", () => {
    for (const source of arabicSentenceLessons) {
      const originalArabic = source.studyCards.map((card) => card.arabic);
      const lesson = localizeLessonContent(source, "en");
      expectEnglishLesson(lesson);
      expect(lesson.studyCards?.map((card) => card.arabic)).toEqual(originalArabic);
      expect(lesson.questions.length).toBe(source.questions.length);
    }
    expect(localizeLessonContent(arabicSentenceLessons[0], "en").studyCards?.[0].translation).toBe("What is this?");
  });

  it("translates greeting cards and both directions of phrase questions", () => {
    const source: LocalizableLesson = {
      id: 30,
      title: "Приветствие",
      goal: "Поздоровайся и ответь.",
      letters: [],
      studyCards: [
        { arabic: "السَّلَامُ عَلَيْكُمْ", transliteration: "ас-саляму алейкум", translation: "Мир вам" },
        { arabic: "وَعَلَيْكُمُ السَّلَامُ", transliteration: "уа алейкуму-с-салям", translation: "И вам мир" },
      ],
      questions: [
        {
          prompt: "Что означает эта фраза?",
          options: ["Мир вам", "И вам мир"],
          correct: "Мир вам",
          explanation: "Русский ответ.",
          stimulus: "السَّلَامُ عَلَيْكُمْ",
          stimulusLang: "ar",
          stimulusDir: "rtl",
        },
        {
          prompt: "Выбери арабскую фразу для этого значения.",
          options: ["السَّلَامُ عَلَيْكُمْ", "وَعَلَيْكُمُ السَّلَامُ"],
          correct: "السَّلَامُ عَلَيْكُمْ",
          explanation: "Русский ответ.",
          stimulus: "Мир вам",
          stimulusLang: "ru",
          stimulusDir: "ltr",
        },
      ],
    };

    const lesson = localizeLessonContent(source, "en");
    expectEnglishLesson(lesson);
    expect(lesson.studyCards?.map((card) => card.arabic)).toEqual(source.studyCards?.map((card) => card.arabic));
    expect(lesson.questions[1].stimulus).toBe("Peace be upon you");
    expect(lesson.questions[1].optionsLang).toBe("ar");
  });

  it("preserves the source object for the Russian locale and translates known game phrases", () => {
    const source = arabicReadingLessons[0];
    expect(localizeLessonContent(source, "ru")).toBe(source);
    expect(getEnglishPhraseTranslation("هَٰذَا كِتَابٌ.", "книга")).toBe("This is a book.");
    expect(getEnglishPhraseTranslation("not in dictionary", "исходный текст")).toBe("исходный текст");
  });
});
