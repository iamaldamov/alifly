import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { DailyGoal } from "./DailyQuest";
import AuthLauncher from "./auth/AuthLauncher";
import LevelPlacement from "./LevelPlacement";
import LearningMap, { type LearningAchievement, type LearningMapStage } from "./LearningMap";
import { isLearningLevel, type LearningLevel } from "./learning-level";
import { type Word, WORDS as WORD_GAME_WORDS } from "./data/arabic-vocabulary";
import { useAuth } from "./auth/AuthContext";
import ArabicLetterNames from "./data/arabic-letter-names.json";
import { arabicReadingLessons } from "./data/arabic-reading-lessons";
import { arabicSentenceLessons } from "./data/arabic-sentence-lessons";
import { normalizeCompletedLessonIds, normalizeDailyLessonIds } from "./lib/lesson-progress";
import { getRequiredCorrectAnswers, hasPassedLesson, LESSON_PASS_PERCENT } from "./lib/lesson-mastery";
import { appendReviewResult, createMemoryItem, getDueMemoryItems, reviewMemoryItem } from "./memory/engine";
import { loadMemoryState, saveMemoryState } from "./memory/storage";
import { createCloudMemoryPayload, mergeMemoryStates, parseCloudMemoryState } from "./memory/cloud";
const CLOUD_MEMORY_SYNC_ENABLED = import.meta.env.VITE_ENABLE_CLOUD_MEMORY_SYNC === "true";
import { db } from "./lib/firebase";
import { getDoc, runTransaction, doc, serverTimestamp } from "firebase/firestore";
import { createLessonMemoryIdentity } from "./memory/lessonAdapter";
import { getMemoryInsights } from "./memory/analytics";
import { EMPTY_MEMORY_STATE, type MemoryState } from "./memory/types";
import { canSaveCloudProgress } from "./lib/cloud-progress-owner";
import { getCloudRetryTarget } from "./lib/cloud-sync-retry";
import { readProgressCache, writeProgressCache } from "./lib/progress-cache";
import { migrateLegacyPair } from "./lib/progress-migration";
import RouteLoadingExperience from "./RouteLoadingExperience";
import LanguageSwitcher from "./i18n/LanguageSwitcher";
import { useLanguage } from "./i18n/LanguageProvider";
import MotionEnhancements from "./MotionEnhancements";
import "./styles.css";
import SeoResourceNavigation from "./SeoResourceNavigation";
import "./loading-experience.css";
import "./forest-glass.css";
import "./experience-polish.css";
import "./lime-noir.css";
import "./level-placement.css";
import "./premium-interaction.css";
import "./expanded-hero.css";
import "./lesson-experience-polish.css";
import "./classic-monochrome.css";
import "./homepage-redesign.css";
import "./workspace-light-theme.css";
import "./auth-welcome.css";
import "./readability-and-practice.css";
import "./modern-module-experience.css";
import type { Language } from "./i18n/language";
import { ENGLISH_LETTERS, localizeLessonContent } from "./i18n/lesson-content";

const WordGame = lazy(() => import("./WordGame"));

const arabicLetterNames = Object.fromEntries(
  ArabicLetterNames.map(({ character, name }) => [character, name]),
) as Record<string, string>;

type Stage = {
  id: number;
  title: string;
  description: string;
  icon: string;
  lessons: number;
  status: "available" | "locked";
};

type Question = {
  prompt: string;
  options: string[];
  correct: string;
  explanation: string;
  mode?: "choice" | "recall";
  stimulus?: string;
  stimulusLang?: "ar" | "ru" | "en";
  stimulusDir?: "rtl" | "ltr";
  acceptedAnswers?: string[];
  optionsLang?: "ar" | "ru" | "en";
  optionsDir?: "rtl" | "ltr";
  optionsStyle?: "letter" | "phrase" | "text";
};

type StudyCard = {
  arabic: string;
  transliteration: string;
  translation: string;
  note?: string;
};

type Lesson = {
  id: number;
  title: string;
  goal: string;
  letters: { character: string; name: string; note?: string }[];
  studyCards?: StudyCard[];
  questions: Question[];
};

const stages: Stage[] = [
  { id: 1, title: "Арабский алфавит", description: "Знакомство с 28 буквами и их звучанием", icon: "ا", lessons: 9, status: "available" },
  { id: 2, title: "Огласовки и чтение", description: "Краткие и долгие гласные, соединение букв и базовые знаки чтения", icon: "َ", lessons: 8, status: "locked" },
  { id: 3, title: "Слова и первые предложения", description: "Читай знакомые слова, короткие фразы и простые предложения", icon: "ك", lessons: 5, status: "locked" },
  { id: 4, title: "Первые диалоги", description: "Приветствия и простые разговоры на современном литературном арабском", icon: "م", lessons: 5, status: "locked" },
];

const legacyLessons: Lesson[] = [
  {
    id: 1,
    title: "Первые четыре буквы",
    goal: "Научись узнавать алиф, ба, та и са.",
    letters: [
      { character: "ا", name: "алиф", note: "Прямая вертикальная форма." },
      { character: "ب", name: "ба", note: "Одна точка снизу." },
      { character: "ت", name: "та", note: "Две точки сверху." },
      { character: "ث", name: "са (межзубная)", note: "Три точки сверху. Кончик языка слегка располагается между верхними и нижними зубами; звук произносится без голоса. Это не обычное русское «с»." },
    ],
    questions: [
      { prompt: "У какой буквы одна точка снизу?", options: ["ت", "ب", "ث"], correct: "ب", explanation: "Это ба — ب. У неё одна точка под буквой." },
      { prompt: "Найди букву «та».", options: ["ث", "ا", "ت"], correct: "ت", explanation: "Это та — ت. У неё две точки сверху." },
      { prompt: "Узнай алиф.", options: ["ا", "ب", "ث"], correct: "ا", explanation: "Это алиф — ا. Он выглядит как вертикальная линия." },
    ],
  },
  {
    id: 2,
    title: "Буквы с одной, двумя и тремя точками",
    goal: "Познакомься с джим, ха, ха, даль и заль.",
    letters: [
      { character: "ج", name: "джим", note: "Одна точка снизу." },
      { character: "ح", name: "ха (глубокая)", note: "Без точек. Глухой глоточный звук; обычная русская «х» не передаёт его точно." },
      { character: "خ", name: "ха (с трением)", note: "Одна точка сверху. Шумный звук, похожий на русское «х»." },
      { character: "د", name: "даль", note: "Без точек." },
      { character: "ذ", name: "заль (межзубная)", note: "Одна точка сверху. Кончик языка слегка выходит между зубами; звук произносится с голосом." },
    ],
    questions: [
      { prompt: "Найди джим — букву с точкой снизу.", options: ["ح", "ج", "خ"], correct: "ج", explanation: "Это джим — ج. Её отличительный знак — точка снизу." },
      { prompt: "Какая буква не имеет точек?", options: ["خ", "ذ", "ح"], correct: "ح", explanation: "Это ха — ح. У неё нет точек." },
      { prompt: "Найди даль.", options: ["د", "ذ", "ج"], correct: "د", explanation: "Это даль — د. Она пишется без точки." },
    ],
  },
  {
    id: 3,
    title: "Буквы ра, зай, син и шин",
    goal: "Научись различать четыре новые буквы.",
    letters: [
      { character: "ر", name: "ра" },
      { character: "ز", name: "зай", note: "Одна точка сверху." },
      { character: "س", name: "син", note: "Три зубца, без точек." },
      { character: "ش", name: "шин", note: "Три точки сверху." },
    ],
    questions: [
      { prompt: "Найди букву «зай».", options: ["ر", "ز", "س"], correct: "ز", explanation: "Это зай — ز. У неё одна точка сверху." },
      { prompt: "Какая буква имеет три точки сверху?", options: ["ش", "س", "ر"], correct: "ش", explanation: "Это шин — ش. Три точки отличают её от син — س." },
      { prompt: "Найди син без точек.", options: ["ز", "ش", "س"], correct: "س", explanation: "Это син — س. У неё три зубца и нет точек." },
    ],
  },
  {
    id: 4,
    title: "Буквы с особым произношением",
    goal: "Познакомься с буквами сад, дад, та, за, айн и гайн. Научись отличать эмфатические звуки от похожих обычных согласных.",
    letters: [
      { character: "ص", name: "сад", note: "Эмфатический звук, не обычное русское «с». При произнесении задняя часть языка отодвигается к верхней части глотки." },
      { character: "ض", name: "дад", note: "Эмфатический согласный, не обычное русское «д». Отличается от د дополнительным сужением в верхней части глотки." },
      { character: "ط", name: "та", note: "Эмфатический звук, не обычное русское «т». Отличается от ت дополнительным сужением в верхней части глотки." },
      { character: "ظ", name: "за (твёрдая межзубная)", note: "Одна точка сверху. В литературном арабском это звонкий межзубный эмфатический звук; русская «з» — лишь приблизительная подсказка." },
      { character: "ع", name: "айн", note: "Глубокий гортанный звук, без точного аналога в русском." },
      { character: "غ", name: "гайн", note: "Звонкий звук, образуется в глубине горла." },
    ],
    questions: [
      { prompt: "Найди букву «айн».", options: ["غ", "ع", "ط"], correct: "ع", explanation: "Это айн — ع. Её произношение требует отдельной практики." },
      { prompt: "Какая буква имеет одну точку сверху и относится к этой группе?", options: ["ص", "ض", "ظ"], correct: "ظ", explanation: "Это за — ظ. У неё одна точка сверху." },
      { prompt: "Найди гайн.", options: ["ع", "غ", "ص"], correct: "غ", explanation: "Это гайн — غ. У неё одна точка сверху." },
    ],
  },
  {
    id: 5,
    title: "Последние буквы алфавита",
    goal: "Познакомься с оставшимися буквами и заверши первый блок.",
    letters: [
      { character: "ف", name: "фа" },
      { character: "ق", name: "къаф", note: "Глубокий заднеязычный звук; не обычное русское «к»." },
      { character: "ك", name: "каф" },
      { character: "ل", name: "лям" },
      { character: "م", name: "мим" },
      { character: "ن", name: "нун" },
      { character: "ه", name: "ха (лёгкая)", note: "Лёгкий выдох, не путай с ح и خ." },
      { character: "و", name: "уау" },
      { character: "ي", name: "йа" },
    ],
    questions: [
      { prompt: "Найди букву «фа».", options: ["ق", "ف", "ك"], correct: "ف", explanation: "Это фа — ف. У неё одна точка сверху." },
      { prompt: "Найди букву «мим».", options: ["ن", "م", "ل"], correct: "م", explanation: "Это мим — م." },
      { prompt: "Какая буква называется «йа»?", options: ["و", "ه", "ي"], correct: "ي", explanation: "Это йа — ي." },
    ],
  },
];

function makeMicroLesson(
  sourceIndex: number,
  id: number,
  title: string,
  goal: string,
  letterIndexes: number[],
  questionIndexes: number[],
): Lesson {
  const source = legacyLessons[sourceIndex];
  return {
    id,
    title,
    goal,
    letters: letterIndexes.map((index) => source.letters[index]),
    questions: questionIndexes.map((index) => source.questions[index]).filter(Boolean),
  };
}

// Nine short lessons of 2–4 letters. Existing Arabic letter notes are reused unchanged.
const lessons: Lesson[] = [
  { ...legacyLessons[0], id: 20, title: "Алиф, ба, та и са", goal: "Научись узнавать и самостоятельно вспоминать алиф, ба, та и са." },
  makeMicroLesson(1, 21, "Джим, ха и ха", "Различай три похожие по основе буквы и обращай внимание на точки.", [0, 1, 2], [0, 1]),
  makeMicroLesson(1, 22, "Даль и заль", "Запомни пару букв, которые отличаются точкой сверху.", [3, 4], [2]),
  { ...legacyLessons[2], id: 23, title: "Ра, зай, син и шин" },
  makeMicroLesson(3, 24, "Сад, дад и эмфатическая та", "Познакомься с тремя эмфатическими согласными и их особенностями.", [0, 1, 2], []),
  makeMicroLesson(3, 25, "За, айн и гайн", "Различай три буквы с особыми артикуляционными особенностями.", [3, 4, 5], [0, 1, 2]),
  makeMicroLesson(4, 26, "Фа, къаф и каф", "Сравни три буквы и запомни их характерные формы.", [0, 1, 2], [0]),
  makeMicroLesson(4, 27, "Лям, мим и нун", "Закрепи три новые буквы и их отличительные формы.", [3, 4, 5], [1]),
  makeMicroLesson(4, 28, "Ха, уау и йа", "Заверши знакомство с алфавитом: изучи последние три буквы.", [6, 7, 8], [2]),
];

const stageTwoLessons: Lesson[] = [
  {
    id: 6,
    title: "Фатха — короткий звук «а»",
    goal: "Узнай знак фатха и научись читать простые сочетания с ним.",
    letters: [
      { character: "بَ", name: "ба", note: "Фатха над буквой даёт короткий звук «а»." },
      { character: "تَ", name: "та", note: "Та с фатхой читается как «та»." },
      { character: "مَ", name: "ма", note: "Мим с фатхой читается как «ма»." },
    ],
    questions: [
      { prompt: "Как называется знак над буквой, который даёт короткий звук «а»?", options: [], correct: "Фатха", explanation: "Фатха — короткая диагональная черта над буквой. Например: بَ — «ба».", mode: "recall" },
      { prompt: "Как читается сочетание بَ?", options: [], correct: "ба", explanation: "Буква ба с фатхой читается «ба».", mode: "recall" },
      { prompt: "Где находится фатха?", options: [], correct: "Над буквой", explanation: "Фатха ставится над согласной буквой.", mode: "recall" },
    ],
  },
  {
    id: 7,
    title: "Кясра — короткий звук «и»",
    goal: "Научись замечать кясру под буквой и читать сочетания с ней.",
    letters: [
      { character: "بِ", name: "би", note: "Кясра под буквой даёт короткий звук «и»." },
      { character: "تِ", name: "ти", note: "Та с кясрой читается как «ти»." },
      { character: "مِ", name: "ми", note: "Мим с кясрой читается как «ми»." },
    ],
    questions: [
      { prompt: "Как называется короткая черта под буквой?", options: [], correct: "Кясра", explanation: "Кясра — короткая черта под буквой. Она обозначает короткий звук «и».", mode: "recall" },
      { prompt: "Как читается сочетание بِ?", options: [], correct: "би", explanation: "Ба с кясрой читается «би».", mode: "recall" },
      { prompt: "Где ставится кясра?", options: [], correct: "Под буквой", explanation: "Кясра располагается под согласной буквой.", mode: "recall" },
    ],
  },
  {
    id: 8,
    title: "Дамма — короткий звук «у»",
    goal: "Познакомься с даммой и сравни три основные огласовки.",
    letters: [
      { character: "بُ", name: "бу", note: "Дамма над буквой даёт короткий звук «у»." },
      { character: "تُ", name: "ту", note: "Та с даммой читается как «ту»." },
      { character: "مُ", name: "му", note: "Мим с даммой читается как «му»." },
    ],
    questions: [
      { prompt: "Как называется знак, похожий на маленькую запятую над буквой?", options: [], correct: "Дамма", explanation: "Дамма ставится над буквой и обозначает короткий звук «у».", mode: "recall" },
      { prompt: "Как читается сочетание بُ?", options: [], correct: "бу", explanation: "Ба с даммой читается «бу».", mode: "recall" },
      { prompt: "Какое соответствие верное?", options: [], correct: "Дамма — «у»", explanation: "Запомни: фатха — короткое «а», кясра — короткое «и», дамма — короткое «у».", mode: "recall" },
    ],
  },
  ...arabicReadingLessons,
];


type VocabularyCard = StudyCard & {
  acceptedTransliterations: string[];
};

// Reuse the twelve reviewed beginner words already used by the standalone vocabulary game.
const expandedVocabularyCards: VocabularyCard[] = WORD_GAME_WORDS.map((word) => ({
  ...word,
  acceptedTransliterations: [word.transliteration],
}));

function createChoiceOptions(correct: string, candidates: string[], count = 4): string[] {
  const distractors = [...new Set(candidates.filter((candidate) => candidate !== correct && candidate.trim().length > 0))];
  return shuffleItems([correct, ...shuffleItems(distractors).slice(0, count - 1)]);
}

function makeVocabularyLesson(
  id: number,
  title: string,
  goal: string,
  cards: VocabularyCard[],
  questionStyle: "full" | "mixed" = "full",
): Lesson {
  const transliterationPool = expandedVocabularyCards.map((card) => card.transliteration);
  const translationPool = expandedVocabularyCards.map((card) => card.translation);

  const questions: Question[] = cards.flatMap((card, index) => {
    const readingQuestion: Question = {
      prompt: "Как читается это слово?",
      options: createChoiceOptions(card.transliteration, transliterationPool),
      correct: card.transliteration,
      mode: "choice",
      stimulus: card.arabic,
      stimulusLang: "ar",
      stimulusDir: "rtl",
      optionsLang: "ru",
      optionsDir: "ltr",
      optionsStyle: "text",
      explanation: card.arabic + " — " + card.transliteration + ".",
    };
    const meaningQuestion: Question = {
      prompt: "Что означает это слово?",
      options: createChoiceOptions(card.translation, translationPool),
      correct: card.translation,
      mode: "choice",
      stimulus: card.arabic,
      stimulusLang: "ar",
      stimulusDir: "rtl",
      optionsLang: "ru",
      optionsDir: "ltr",
      optionsStyle: "text",
      explanation: card.arabic + " — «" + card.translation + "».",
    };
    return questionStyle === "mixed"
      ? [index % 2 === 0 ? readingQuestion : meaningQuestion]
      : [readingQuestion, meaningQuestion];
  });

  return { id, title, goal, letters: [], studyCards: cards, questions };
}

const stageThreeLessons: Lesson[] = [
  makeVocabularyLesson(
    35,
    "Книга, ручка, вода и хлеб",
    "Изучи четыре повседневных слова. Сначала прочитай арабскую запись, затем открой подсказку.",
    [
      { ...expandedVocabularyCards[0], note: "Алиф после ت обозначает долгий звук «а»." },
      { ...expandedVocabularyCards[4], note: "Буква ق произносится глубже, чем ك." },
      expandedVocabularyCards[3],
      expandedVocabularyCards[11],
    ],
  ),
  makeVocabularyLesson(
    36,
    "Дом, дверь, школа и стул",
    "Запомни ещё четыре знакомых предмета и места. Карточку можно открыть, когда попробуешь вспомнить значение.",
    [
      expandedVocabularyCards[2],
      expandedVocabularyCards[1],
      expandedVocabularyCards[7],
      expandedVocabularyCards[10],
    ],
  ),
  makeVocabularyLesson(
    37,
    "Повторение 12 слов",
    "Пройди все двенадцать слов в карточках, а затем закрепи их короткими заданиями на выбор.",
    expandedVocabularyCards,
    "mixed",
  ),
  ...arabicSentenceLessons,
];

type IntroCard = StudyCard & {
  acceptedTransliterations: string[];
  acceptedTranslations?: string[];
  recallCue?: string;
};

function makeIntroductionLesson(
  id: number,
  title: string,
  goal: string,
  cards: IntroCard[],
): Lesson {
  const translationPool = cards.map((card) => card.translation);
  const arabicPhrasePool = cards.map((card) => card.arabic);
  const questions: Question[] = cards.flatMap((card) => [
    {
      prompt: "Что означает эта фраза?",
      options: createChoiceOptions(card.translation, translationPool),
      correct: card.translation,
      mode: "choice",
      stimulus: card.arabic,
      stimulusLang: "ar",
      stimulusDir: "rtl",
      optionsLang: "ru",
      optionsDir: "ltr",
      optionsStyle: "text",
      explanation: `Это значит: «${card.translation}». Произношение: ${card.transliteration}.`,
    },
    {
      prompt: "Выбери арабскую фразу для этого значения.",
      options: createChoiceOptions(card.arabic, arabicPhrasePool),
      correct: card.arabic,
      mode: "choice",
      stimulus: card.recallCue ?? card.translation,
      stimulusLang: "ru",
      stimulusDir: "ltr",
      optionsLang: "ar",
      optionsDir: "rtl",
      optionsStyle: "phrase",
      explanation: `${card.arabic} — ${card.transliteration}. Это значит: «${card.translation}».`,
    },
  ]);
  return {
    id,
    title,
    goal,
    letters: [],
    studyCards: cards,
    questions,
  };
}

const stageFourLessons: Lesson[] = [
  makeIntroductionLesson(
    30,
    "Приветствие и ответ",
    "Научись начинать разговор и отвечать на приветствие. Сначала пойми пару, затем вспоминай её без подсказки.",
    [
      {
        arabic: "السَّلَامُ عَلَيْكُمْ",
        transliteration: "ас-саляму алейкум",
        translation: "Мир вам",
        acceptedTransliterations: ["as-salamu alaykum", "assalamu alaykum", "ас-саляму алейкум", "ассаляму алейкум"],
        acceptedTranslations: ["мир вам", "мир вам всем"],
      },
      {
        arabic: "وَعَلَيْكُمُ السَّلَامُ",
        transliteration: "уа алейкуму-с-салям",
        translation: "И вам мир",
        acceptedTransliterations: ["wa alaykumu s-salam", "waalaykumu salam", "уа алейкуму салям", "уа алейкуму ссалям"],
        acceptedTranslations: ["и вам мир", "и вам мир тоже"],
      },
      {
        arabic: "مَرْحَبًا",
        transliteration: "мархабан",
        translation: "Здравствуйте",
        acceptedTransliterations: ["marhaban", "мархабан"],
        acceptedTranslations: ["здравствуйте", "привет", "добро пожаловать"],
      },
      {
        arabic: "أَهْلًا وَسَهْلًا",
        transliteration: "ахлян уа сахлян",
        translation: "Добро пожаловать",
        acceptedTransliterations: ["ahlan wa sahlan", "ахлан уа сахлан", "ахлан васахлан"],
        acceptedTranslations: ["добро пожаловать", "добро пожаловать к нам"],
      },
    ],
  ),
  makeIntroductionLesson(
    31,
    "Как тебя зовут?",
    "Спроси имя собеседника, ответь о себе и обрати внимание на форму обращения к мужчине и женщине.",
    [
      {
        arabic: "مَا اسْمُكَ؟",
        transliteration: "маа исмука?",
        translation: "Как тебя зовут?",
        note: "Форма обращения к мужчине.",
        recallCue: "Как тебя зовут? (обращение к мужчине)",
        acceptedTransliterations: ["ma ismuka", "maa ismuka", "ма исмука"],
        acceptedTranslations: ["как тебя зовут", "какое у тебя имя", "как вас зовут"],
      },
      {
        arabic: "مَا اسْمُكِ؟",
        transliteration: "маа исмуки?",
        translation: "Как тебя зовут?",
        note: "Форма обращения к женщине.",
        recallCue: "Как тебя зовут? (обращение к женщине)",
        acceptedTransliterations: ["ma ismuki", "maa ismuki", "ма исмуки"],
        acceptedTranslations: ["как тебя зовут", "какое у тебя имя", "как вас зовут"],
      },
      {
        arabic: "اسْمِي ...",
        transliteration: "исми ...",
        translation: "Меня зовут…",
        acceptedTransliterations: ["ismi", "исми"],
        acceptedTranslations: ["меня зовут", "мое имя"],
      },
      {
        arabic: "تَشَرَّفْنَا",
        transliteration: "ташаррафна",
        translation: "Рад(а) знакомству",
        acceptedTransliterations: ["tasharrafna", "ташаррафна"],
        acceptedTranslations: ["рад знакомству", "рада знакомству", "приятно познакомиться", "рад а знакомству"],
      },
    ],
  ),
  makeIntroductionLesson(
    32,
    "Откуда ты?",
    "Спроси, откуда человек, ответь о себе и различай формы обращения к мужчине и женщине.",
    [
      {
        arabic: "مِنْ أَيْنَ أَنْتَ؟",
        transliteration: "мин айна анта?",
        translation: "Откуда ты?",
        note: "Форма обращения к мужчине.",
        recallCue: "Откуда ты? (обращение к мужчине)",
        acceptedTransliterations: ["min ayna anta", "min aina anta", "мин айна анта"],
        acceptedTranslations: ["откуда ты", "откуда вы"],
      },
      {
        arabic: "مِنْ أَيْنَ أَنْتِ؟",
        transliteration: "мин айна анти?",
        translation: "Откуда ты?",
        note: "Форма обращения к женщине.",
        recallCue: "Откуда ты? (обращение к женщине)",
        acceptedTransliterations: ["min ayna anti", "min aina anti", "мин айна анти"],
        acceptedTranslations: ["откуда ты", "откуда вы"],
      },
      {
        arabic: "أَنَا مِنْ ...",
        transliteration: "ана мин ...",
        translation: "Я из…",
        acceptedTransliterations: ["ana min", "anaa min", "ана мин"],
        acceptedTranslations: ["я из", "я родом из"],
      },
      {
        arabic: "أَنَا مِنْ رُوسِيَا",
        transliteration: "ана мин русийа",
        translation: "Я из России",
        acceptedTransliterations: ["ana min rusiya", "anaa min rusiya", "ана мин русия"],
        acceptedTranslations: ["я из россии", "я родом из россии"],
      },
    ],
  ),
  makeIntroductionLesson(
    33,
    "Как дела?",
    "Спроси, как дела, ответь вежливо и верни вопрос собеседнику.",
    [
      {
        arabic: "كَيْفَ حَالُكَ؟",
        transliteration: "кайфа хаалюка?",
        translation: "Как ты?",
        note: "Форма обращения к мужчине.",
        recallCue: "Как ты? (обращение к мужчине)",
        acceptedTransliterations: ["kayfa haluka", "kayfa haaluka", "кайфа халука"],
        acceptedTranslations: ["как ты", "как дела", "как поживаешь"],
      },
      {
        arabic: "كَيْفَ حَالُكِ؟",
        transliteration: "кайфа хаалюки?",
        translation: "Как ты?",
        note: "Форма обращения к женщине.",
        recallCue: "Как ты? (обращение к женщине)",
        acceptedTransliterations: ["kayfa haluki", "kayfa haaluki", "кайфа халики"],
        acceptedTranslations: ["как ты", "как дела", "как поживаешь"],
      },
      {
        arabic: "أَنَا بِخَيْرٍ، شُكْرًا",
        transliteration: "ана бихайр, шукраан",
        translation: "У меня всё хорошо, спасибо",
        acceptedTransliterations: ["ana bikhayr shukran", "anaa bikhair shukran", "ана бихайр шукран"],
        acceptedTranslations: ["у меня все хорошо спасибо", "я в порядке спасибо", "все хорошо спасибо"],
      },
      {
        arabic: "وَأَنْتَ؟",
        transliteration: "уа анта?",
        translation: "А ты?",
        note: "При обращении к женщине: وَأَنْتِ؟ (wa anti?).",
        recallCue: "А ты? (обращение к мужчине)",
        acceptedTransliterations: ["wa anta", "уа анта"],
        acceptedTranslations: ["а ты", "а вы", "а у тебя"],
      },
      {
        arabic: "الْحَمْدُ لِلَّهِ",
        transliteration: "аль-хамду ли-Ллях",
        translation: "Хвала Аллаху",
        acceptedTransliterations: ["alhamdu lillah", "al hamdu lillah", "альхамду лиллях", "альхамдулиллях"],
        acceptedTranslations: ["хвала аллаху", "слава аллаху", "вся хвала аллаху"],
      },
    ],
  ),
  makeIntroductionLesson(
    34,
    "Знакомство — полный диалог",
    "Собери знакомство от приветствия до вопроса о самочувствии. Это итоговая практика знакомых выражений в контексте.",
    [
      {
        arabic: "السَّلَامُ عَلَيْكُمْ\nوَعَلَيْكُمُ السَّلَامُ",
        transliteration: "ас-саляму алейкум\nуа алейкуму-с-салям",
        translation: "— Мир вам. — И вам мир.",
        acceptedTransliterations: ["as salamu alaykum wa alaykumu salam", "as-salamu alaykum wa alaykumu s-salam", "ассаляму алейкум уа алейкуму салям"],
        acceptedTranslations: ["мир вам и вам мир", "мир вам и вам мир тоже"],
      },
      {
        arabic: "مَا اسْمُكِ؟\nاسْمِي سَارَةُ",
        transliteration: "маа исмуки? исми Саара",
        translation: "— Как тебя зовут? — Меня зовут Сара.",
        note: "Вопрос обращён к женщине.",
        recallCue: "Диалог: спроси у женщины имя и представься Сарой.",
        acceptedTransliterations: ["ma ismuki ismi sara", "maa ismuki ismi sara", "ма исмуки исми сара"],
        acceptedTranslations: ["как тебя зовут меня зовут сара", "меня зовут сара"],
      },
      {
        arabic: "مِنْ أَيْنَ أَنْتِ؟\nأَنَا مِنْ رُوسِيَا",
        transliteration: "мин айна анти? ана мин русийа",
        translation: "— Откуда ты? — Я из России.",
        note: "Форма обращения к женщине.",
        recallCue: "Диалог: спроси женщину, откуда она, и ответь, что ты из России.",
        acceptedTransliterations: ["min ayna anti ana min rusiya", "мин айна анти ана мин русия"],
        acceptedTranslations: ["откуда ты я из россии", "я из россии"],
      },
      {
        arabic: "كَيْفَ حَالُكِ؟\nأَنَا بِخَيْرٍ، شُكْرًا",
        transliteration: "кайфа хаалюки? ана бихайр, шукраан",
        translation: "— Как дела? — Хорошо, спасибо.",
        note: "Форма обращения к женщине.",
        recallCue: "Диалог: спроси женщину, как у неё дела, и ответь, что у тебя всё хорошо.",
        acceptedTransliterations: ["kayfa haluki ana bikhayr shukran", "кайфа халики ана бихайр шукран"],
        acceptedTranslations: ["как дела хорошо спасибо", "у меня все хорошо спасибо"],
      },
      {
        arabic: "تَشَرَّفْنَا",
        transliteration: "ташаррафна",
        translation: "Рад(а) знакомству",
        acceptedTransliterations: ["tasharrafna", "ташаррафна"],
        acceptedTranslations: ["рад знакомству", "рада знакомству", "приятно познакомиться"],
      },
    ],
  ),
];

const recallAliases: Record<string, string[]> = {
  "ا": ["алиф", "alif"],
  "ب": ["ба", "ba"],
  "ت": ["та", "ta"],
  "ث": ["са", "tha", "thāʾ"],
  "ج": ["джим", "jim"],
  "ح": ["ха глубокая", "ha deep"],
  "خ": ["ха", "kha", "khāʾ"],
  "د": ["даль", "dal"],
  "ذ": ["dhāl", "dhal"],
  "ر": ["ра", "ra"],
  "ز": ["зай", "zay"],
  "س": ["син", "sin"],
  "ش": ["шин", "shin"],
  "ص": ["сад", "ṣād", "sad"],
  "ض": ["дад", "ḍād", "dad"],
  "ط": ["эмфатическая та"],
  "ظ": ["эмфатическая за", "emphatic za", "ẓāʾ"],
  "ع": ["айн", "ʿayn", "ayn"],
  "غ": ["гайн", "ghayn", "ghain"],
  "ف": ["фа", "fa"],
  "ق": ["къаф", "qāf", "qaf"],
  "ك": ["каф", "kaf"],
  "ل": ["лям", "lam"],
  "م": ["мим", "mim"],
  "ن": ["нун", "nun"],
  "ه": ["ha light", "лёгкая h"],
  "و": ["уау", "waw"],
  "ي": ["йа", "ya"],
};

function normalizeTypedAnswer(value: string): string {
  return value
    .toLocaleLowerCase("ru-RU")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʼ’'ʾʿ]/g, "")
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]/gi, "");
}

function isCorrectAnswer(question: Question, answer: string): boolean {
  if (question.mode !== "recall") return answer === question.correct;
  const normalized = normalizeTypedAnswer(answer);
  if (!normalized) return false;
  return (question.acceptedAnswers ?? [question.correct])
    .some((candidate) => normalizeTypedAnswer(candidate) === normalized);
}

function buildLetterRecallQuestions(letter: Lesson["letters"][number], language: Language = "ru"): Question[] {
  const namePool = lessons.flatMap((lesson) => lesson.letters.map((item) =>
    language === "en" ? ENGLISH_LETTERS[item.character]?.name ?? item.name : item.name,
  ));
  const english = language === "en";
  return [{
    prompt: english ? "Choose the correct letter name." : "Выбери правильное название буквы.",
    options: createChoiceOptions(letter.name, namePool),
    correct: letter.name,
    mode: "choice",
    stimulus: letter.character,
    stimulusLang: "ar",
    stimulusDir: "rtl",
    optionsLang: english ? "en" : "ru",
    optionsDir: "ltr",
    optionsStyle: "text",
    explanation: english
      ? "This is " + letter.name + " — " + letter.character + "." + (letter.note ? " " + letter.note : "")
      : "Это буква " + letter.name + " — " + letter.character + "." + (letter.note ? " " + letter.note : ""),
  }];
}

function shuffleItems<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function shuffleQuestions(questions: Question[]): Question[] {
  return shuffleItems(questions);
}

function buildVowelPracticeQuestions(lesson: Lesson, language: Language = "ru"): Question[] {
  if (language === "en") {
    const letterReadings: Record<string, string> = {
      "بَ": "ba", "تَ": "ta", "مَ": "ma",
      "بِ": "bi", "تِ": "ti", "مِ": "mi",
      "بُ": "bu", "تُ": "tu", "مُ": "mu",
    };
    const allVowelSounds = Object.values(letterReadings);
    const letterQuestions: Question[] = lesson.letters.map((letter) => {
      const reading = letterReadings[letter.character] ?? letter.name;
      return {
        prompt: "How is this combination pronounced?",
        options: createChoiceOptions(reading, allVowelSounds),
        correct: reading,
        mode: "choice",
        stimulus: letter.character,
        stimulusLang: "ar",
        stimulusDir: "rtl",
        optionsLang: "en",
        optionsDir: "ltr",
        optionsStyle: "text",
        explanation: letter.character + " is pronounced " + reading + ". " + (letter.note ?? ""),
      };
    });
    const syllableSets: Record<number, { text: string; answer: string; explanation: string }[]> = {
      6: [
        { text: "بَتَ", answer: "bata", explanation: "Read from right to left: بَ is ba, followed by تَ, ta. This is a practice syllable sequence, not a word." },
        { text: "مَنَ", answer: "mana", explanation: "Read from right to left: مَ is ma, followed by نَ, na. This is a practice syllable sequence, not a word." },
      ],
      7: [
        { text: "بِتِ", answer: "biti", explanation: "Read from right to left: بِ is bi, followed by تِ, ti. This is a practice syllable sequence, not a word." },
        { text: "مِتِ", answer: "miti", explanation: "Read from right to left: مِ is mi, followed by تِ, ti. This is a practice syllable sequence, not a word." },
      ],
      8: [
        { text: "بُتُ", answer: "butu", explanation: "Read from right to left: بُ is bu, followed by تُ, tu. This is a practice syllable sequence, not a word." },
        { text: "مُتُ", answer: "mutu", explanation: "Read from right to left: مُ is mu, followed by تُ, tu. This is a practice syllable sequence, not a word." },
      ],
    };
    const allSequenceAnswers = Object.values(syllableSets).flat().map((item) => item.answer);
    const sequenceQuestions: Question[] = (syllableSets[lesson.id] ?? []).map((item) => ({
      prompt: "Choose the correct reading from right to left.",
      options: createChoiceOptions(item.answer, allSequenceAnswers),
      correct: item.answer,
      mode: "choice",
      stimulus: item.text,
      stimulusLang: "ar",
      stimulusDir: "rtl",
      optionsLang: "en",
      optionsDir: "ltr",
      optionsStyle: "text",
      explanation: item.explanation,
    }));
    const foundationOptions: Record<number, string[][]> = {
      6: [["Fatḥa", "Kasra", "Ḍamma"], ["ba", "bi", "bu"], ["Above the letter", "Below the letter", "Between letters"]],
      7: [["Kasra", "Fatḥa", "Ḍamma"], ["bi", "ba", "bu"], ["Below the letter", "Above the letter", "Between letters"]],
      8: [["Ḍamma", "Fatḥa", "Kasra"], ["bu", "ba", "bi"], ["Ḍamma — /u/", "Fatḥa — /a/", "Kasra — /i/"]],
    };
    const foundationQuestions: Question[] = lesson.questions.map((question, index) => ({
      ...question,
      options: createChoiceOptions(question.correct, foundationOptions[lesson.id]?.[index] ?? [question.correct]),
      mode: "choice",
      optionsLang: "en",
      optionsDir: "ltr",
      optionsStyle: "text",
    }));
    return shuffleQuestions([...foundationQuestions, ...letterQuestions, ...sequenceQuestions]);
  }
  const allVowelSounds = stageTwoLessons.flatMap((item) => item.letters.map((letter) => letter.name));
  const letterQuestions = lesson.letters.map((letter) => ({
    prompt: "Как читается это сочетание?",
    options: createChoiceOptions(letter.name, allVowelSounds),
    correct: letter.name,
    mode: "choice" as const,
    stimulus: letter.character,
    stimulusLang: "ar" as const,
    stimulusDir: "rtl" as const,
    optionsLang: "ru" as const,
    optionsDir: "ltr" as const,
    optionsStyle: "text" as const,
    explanation: `${letter.character} читается «${letter.name}». ${letter.note ?? ""}`.trim(),
  }));

  const syllableSets: Record<number, { text: string; answer: string; explanation: string }[]> = {
    6: [
      { text: "بَتَ", answer: "бата", explanation: "Справа налево: بَ — «ба», затем تَ — «та». Это учебная цепочка слогов, не слово." },
      { text: "مَنَ", answer: "мана", explanation: "Справа налево: مَ — «ма», затем نَ — «на». Это учебная цепочка слогов, не слово." },
    ],
    7: [
      { text: "بِتِ", answer: "бити", explanation: "Справа налево: بِ — «би», затем تِ — «ти». Это учебная цепочка слогов, не слово." },
      { text: "مِتِ", answer: "мити", explanation: "Справа налево: مِ — «ми», затем تِ — «ти». Это учебная цепочка слогов, не слово." },
    ],
    8: [
      { text: "بُتُ", answer: "буту", explanation: "Справа налево: بُ — «бу», затем تُ — «ту». Это учебная цепочка слогов, не слово." },
      { text: "مُتُ", answer: "муту", explanation: "Справа налево: مُ — «му», затем تُ — «ту». Это учебная цепочка слогов, не слово." },
    ],
  };

  const allSequenceAnswers = Object.values(syllableSets).flat().map((item) => item.answer);
  const sequenceQuestions = (syllableSets[lesson.id] ?? []).map((item) => ({
    prompt: "Выбери правильное чтение цепочки справа налево.",
    options: createChoiceOptions(item.answer, allSequenceAnswers),
    correct: item.answer,
    mode: "choice" as const,
    stimulus: item.text,
    stimulusLang: "ar" as const,
    stimulusDir: "rtl" as const,
    optionsLang: "ru" as const,
    optionsDir: "ltr" as const,
    optionsStyle: "text" as const,
    explanation: item.explanation,
  }));

  const foundationOptions: Record<number, string[][]> = {
    6: [
      ["Фатха", "Кясра", "Дамма"],
      ["ба", "би", "бу"],
      ["Над буквой", "Под буквой", "Между буквами"],
    ],
    7: [
      ["Кясра", "Фатха", "Дамма"],
      ["би", "ба", "бу"],
      ["Под буквой", "Над буквой", "Между буквами"],
    ],
    8: [
      ["Дамма", "Фатха", "Кясра"],
      ["бу", "ба", "би"],
      ["Дамма — «у»", "Фатха — «а»", "Кясра — «и»"],
    ],
  };
  const foundationQuestions = lesson.questions.map((question, index) => ({
    ...question,
    options: createChoiceOptions(question.correct, foundationOptions[lesson.id]?.[index] ?? [question.correct]),
    mode: "choice" as const,
    optionsLang: "ru" as const,
    optionsDir: "ltr" as const,
    optionsStyle: "text" as const,
  }));

  return shuffleQuestions([...foundationQuestions, ...letterQuestions, ...sequenceQuestions]);
}

function buildLessonQuestions(lesson: Lesson, language: Language = "ru"): Question[] {
  if (lesson.id >= 30 || (lesson.id >= 9 && lesson.id <= 13)) return shuffleQuestions(lesson.questions);
  if (lesson.id >= 6 && lesson.id <= 8) return buildVowelPracticeQuestions(lesson, language);

  const allLetters = lessons.flatMap((item) => item.letters);
  const questions = lesson.letters.flatMap((letter) => {
    const distractors = shuffleItems(
      allLetters
        .filter((item) => item.character !== letter.character)
        .map((item) => item.character),
    ).slice(0, 3);

    const recognition: Question = {
      prompt: language === "en" ? "Find the letter “" + letter.name.split(" (")[0] + "”." : "Найди букву «" + letter.name.split(" (")[0] + "».",
      options: shuffleItems([letter.character, ...distractors]),
      correct: letter.character,
      mode: "choice",
      explanation: language === "en"
        ? "This is " + letter.name + " — " + letter.character + "." + (letter.note ? " " + letter.note : "")
        : "Это буква «" + letter.name + "» — " + letter.character + "." + (letter.note ? " " + letter.note : ""),
    };
    return [recognition, ...buildLetterRecallQuestions(letter, language)];
  });

  return shuffleQuestions(questions);
}

function buildExamRecallQuestions(language: Language = "ru"): Question[] {
  const allLetters = lessons.flatMap((lesson) => lesson.letters);
  const sampledQuestions = shuffleQuestions(allLetters.flatMap((letter) => buildLetterRecallQuestions(
    language === "en" ? { ...letter, ...(ENGLISH_LETTERS[letter.character] ?? {}) } : letter,
    language,
  ).slice(0, 1))).slice(0, 10);
  return sampledQuestions.map((question) => ({
    ...question,
    prompt: language === "en" ? "Choose the correct letter name." : "Выбери правильное название буквы.",
  }));
}


function readCompletedLessons(): number[] {
  try {
    const saved = localStorage.getItem("alifly-completed-lessons");
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return normalizeCompletedLessonIds(parsed);
  } catch {
    return [];
  }
}


type Mistake = {
  id: string;
  lessonId: number;
  lessonTitle: string;
  question: Question;
  dueAt: number;
  intervalDays: number;
  repetitions: number;
  easeFactor: number;
  errorCount: number;
  lastCorrect: boolean;
};

const REVIEW_DELAY_MINUTES = 10;

function updateReviewCard(
  previous: Mistake | undefined,
  input: Omit<Mistake, "dueAt" | "intervalDays" | "repetitions" | "easeFactor" | "errorCount" | "lastCorrect">,
  correct: boolean,
): Mistake {
  const repetitions = previous?.repetitions ?? 0;
  const easeFactor = previous?.easeFactor ?? 2.5;
  const leitnerIntervals = [1, 3, 7, 14, 30];
  const intervalDays = correct
    ? leitnerIntervals[Math.min(repetitions, leitnerIntervals.length - 1)]
    : 0;
  const dueAt = correct
    ? Date.now() + intervalDays * 24 * 60 * 60 * 1000
    : Date.now() + REVIEW_DELAY_MINUTES * 60 * 1000;

  return {
    ...input,
    dueAt,
    intervalDays,
    repetitions: correct ? repetitions + 1 : 0,
    easeFactor,
    errorCount: (previous?.errorCount ?? 0) + (correct ? 0 : 1),
    lastCorrect: correct,
  };
}

function readMistakes(): Mistake[] {
  try {
    const saved = localStorage.getItem("alifly-mistakes");
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Mistake =>
      item !== null &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      Number.isInteger(item.lessonId) &&
      typeof item.lessonTitle === "string" &&
      item.question !== null &&
      typeof item.question === "object" &&
      typeof item.question.prompt === "string" &&
      Array.isArray(item.question.options) &&
      typeof item.question.correct === "string" &&
      typeof item.question.explanation === "string"
    ).map((item) => ({
      ...item,
      dueAt: Number.isFinite(item.dueAt) ? item.dueAt : Date.now(),
      intervalDays: Number.isFinite(item.intervalDays) ? item.intervalDays : 0,
      repetitions: Number.isInteger(item.repetitions) ? item.repetitions : 0,
      easeFactor: Number.isFinite(item.easeFactor) ? item.easeFactor : 2.5,
      errorCount: Number.isInteger(item.errorCount) ? Math.max(0, item.errorCount) : (item.intervalDays === 0 ? 1 : 0),
      lastCorrect: typeof item.lastCorrect === "boolean" ? item.lastCorrect : item.intervalDays > 0,
    }));
  } catch {
    return [];
  }
}

function readNumber(key: string): number {
  try {
    const value = Number(localStorage.getItem(key) || 0);
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function readBoolean(key: string): boolean {
  try { return localStorage.getItem(key) === "true"; } catch { return false; }
}

function startingLevelStorageKey(userId: string): string {
  return "alifly-starting-level:" + userId;
}

function readStartingLevel(userId: string): LearningLevel | null {
  try {
    const saved = Number(localStorage.getItem(startingLevelStorageKey(userId)));
    if (isLearningLevel(saved)) return saved;
    const legacy = Number(localStorage.getItem(learningLevelStorageKey(userId)));
    return isLearningLevel(legacy) ? legacy : null;
  } catch {
    return null;
  }
}

function readLastStudyDate(): string {
  try {
    return localStorage.getItem("alifly-last-study-date") || "";
  } catch {
    return "";
  }
}

function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type DailyActivity = { date: string; lessonIds: number[] };

function dailyActivityStorageKey(userId: string): string {
  return `alifly-daily-activity:${userId}`;
}

function dailyGoalStorageKey(userId: string): string {
  return `alifly-daily-goal:${userId}`;
}

function readDailyActivity(userId: string): DailyActivity {
  try {
    const saved = localStorage.getItem(dailyActivityStorageKey(userId));
    if (!saved) return { date: "", lessonIds: [] };
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return { date: "", lessonIds: [] };

    const value = parsed as { date?: unknown; lessonIds?: unknown };
    if (typeof value.date !== "string" || !Array.isArray(value.lessonIds)) {
      return { date: "", lessonIds: [] };
    }

    const lessonIds = normalizeDailyLessonIds(value.lessonIds);
    return { date: value.date, lessonIds };
  } catch {
    return { date: "", lessonIds: [] };
  }
}

function readDailyGoal(userId: string): DailyGoal {
  try {
    const saved = Number(localStorage.getItem(dailyGoalStorageKey(userId)));
    return saved === 2 || saved === 3 ? saved : 1;
  } catch {
    return 1;
  }
}

function hasDailyGoalChoice(userId: string): boolean {
  try {
    return localStorage.getItem(dailyGoalStorageKey(userId)) !== null;
  } catch {
    return true;
  }
}

function learningLevelStorageKey(userId: string): string {
  return `alifly-learning-level:${userId}`;
}

function readLearningLevel(userId: string): LearningLevel {
  try {
    const value = Number(localStorage.getItem(learningLevelStorageKey(userId)));
    return isLearningLevel(value) ? value : 1;
  } catch {
    return 1;
  }
}

function withLegacyProgressDefaults(
  value: Record<string, unknown>,
  startingLevelFallback: unknown = null,
): Record<string, unknown> {
  const field = (key: string, fallback: unknown) =>
    value[key] === undefined ? fallback : value[key];

  return {
    completed_lesson_ids: field("completed_lesson_ids", []),
    mistakes: field("mistakes", []),
    streak: field("streak", 0),
    last_study_date: field("last_study_date", null),
    exam_passed: field("exam_passed", false),
    daily_goal: field("daily_goal", 1),
    daily_activity: field("daily_activity", { date: "", lessonIds: [] }),
    starting_level: field("starting_level", startingLevelFallback),
  };
}

type WorkspaceNavIconName = "home" | "book" | "repeat" | "info" | "compass";

function WorkspaceNavIcon({ name }: { name: WorkspaceNavIconName }) {
  const iconPaths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9 21v-7h6v7" />
      </>
    ),
    book: (
      <>
        <path d="M12 7v14" />
        <path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 3 3 3 0 0 0-3-3H5a2 2 0 0 1-2-2Z" />
      </>
    ),
    repeat: (
      <>
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11V9a3 3 0 0 1 3-3h15" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v2a3 3 0 0 1-3 3H3" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z" />
      </>
    ),
  };

  return (
    <svg
      className="workspace-nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconPaths[name]}
    </svg>
  );
}

export default function App() {
  const { language, t } = useLanguage();
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const localizedStages = stages.map((stage): Stage => {
    switch (stage.id) {
      case 1: return { ...stage, title: t("stage1Title"), description: t("stage1Description") };
      case 2: return { ...stage, title: t("stage2Title"), description: t("stage2Description") };
      case 3: return { ...stage, title: t("stage3Title"), description: t("stage3Description") };
      case 4: return { ...stage, title: t("stage4Title"), description: t("stage4Description") };
      default: return stage;
    }
  });
  const routeHandled = useRef<string | null>(null);
  const [isTopbarHidden, setIsTopbarHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - lastScrollY.current;

      if (currentScrollY <= 24) {
        setIsTopbarHidden(false);
      } else if (scrollDelta > 5 && currentScrollY > 72) {
        setIsTopbarHidden(true);
      } else if (scrollDelta < -5) {
        setIsTopbarHidden(false);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);
  const routePath = location.pathname.replace(/\/+$/, "") || "/";
  const appPrefix = routePath === "/arabic" || routePath.startsWith("/arabic/") ? "/arabic" : "";
  const appRoutePath = appPrefix ? routePath.slice(appPrefix.length) || "/" : routePath;
  const isLessonsRoute = appRoutePath === "/lessons";
  const isAlifRoute = appRoutePath === "/lessons/alif";
  const isLoginRoute = appRoutePath === "/login";
  const seoNavigationVariant = isLoginRoute ? null : isAlifRoute ? "alif" : isLessonsRoute ? "lessons" : appPrefix === "/arabic" && appRoutePath === "/" ? "arabic" : null;
  const [activeView, setActiveView] = useState<"home" | "learning" | "practice" | "progress" | "about">(() => appRoutePath === "/lessons" || appRoutePath.startsWith("/lessons/") ? "learning" : "home");
  const dailyUserId = user?.uid ?? "guest";
  const [dailyGoal, setDailyGoal] = useState<DailyGoal>(() => readDailyGoal("guest"));
  const [dailyActivity, setDailyActivity] = useState<DailyActivity>(() => readDailyActivity("guest"));
  const [showSettings, setShowSettings] = useState(false);
  const [learningLevel, setLearningLevel] = useState<LearningLevel>(() => readLearningLevel("guest"));
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudLoadSucceeded, setCloudLoadSucceeded] = useState(false);
  const [offlineRecoveryConflict, setOfflineRecoveryConflict] = useState(false);
  const [startingLevel, setStartingLevel] = useState<LearningLevel | null>(() => readStartingLevel("guest"));
  const [showLevelSettings, setShowLevelSettings] = useState(false);
  const [showWordGame, setShowWordGame] = useState(false);
  const [progressOwnerId, setProgressOwnerId] = useState("guest");
  const [cloudSaveStatus, setCloudSaveStatus] = useState<"idle" | "loading" | "pending" | "saving" | "saved" | "error">("idle");
  const [cloudLoadRetryKey, setCloudLoadRetryKey] = useState(0);
  const [cloudSaveRetryKey, setCloudSaveRetryKey] = useState(0);
  const [selectedStage, setSelectedStage] = useState<Stage | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [lessonPhase, setLessonPhase] = useState<"study" | "practice">("study");
  const [showAlphabetTips, setShowAlphabetTips] = useState(false);
  const [activeLetterIndex, setActiveLetterIndex] = useState(0);
  const [activeStudyCardIndex, setActiveStudyCardIndex] = useState(0);
  const [isStudyCardRevealed, setIsStudyCardRevealed] = useState(false);
  const [letterSwipeDirection, setLetterSwipeDirection] = useState<"left" | "right">("left");
  const [showSwipeHint, setShowSwipeHint] = useState(() => {
    try { return localStorage.getItem("alifly-swipe-hint-seen") !== "1"; } catch { return true; }
  });
  const letterTouchStartX = useRef<number | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [lessonFinished, setLessonFinished] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<number[]>(readCompletedLessons);
  const [mistakes, setMistakes] = useState<Mistake[]>(readMistakes);
  const [memoryState, setMemoryState] = useState<MemoryState>(() => loadMemoryState(null));
  const [memoryOwnerId, setMemoryOwnerId] = useState("guest");
  const [memoryCloudReady, setMemoryCloudReady] = useState(false);
  const [memoryCloudStatus, setMemoryCloudStatus] = useState<"local" | "loading" | "pending" | "saving" | "saved" | "error">("local");
  const [memorySyncRetry, setMemorySyncRetry] = useState(0);
  const savedMemoryAssessmentRef = useRef<string | null>(null);
  const saveMemoryAssessmentRef = useRef<() => void>(() => {});
  const [streak, setStreak] = useState<number>(() => readNumber("alifly-streak"));
  const [lastStudyDate, setLastStudyDate] = useState<string>(readLastStudyDate);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewMistakeIds, setReviewMistakeIds] = useState<string[]>([]);
  const [examMode, setExamMode] = useState(false);
  const [examPassed, setExamPassed] = useState<boolean>(() => readBoolean("alifly-stage-1-exam-passed"));
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState("incorrect_answer");
  const [reportDescription, setReportDescription] = useState("");
  const [reportStatus, setReportStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    setDailyGoal(readDailyGoal(dailyUserId));
    setDailyActivity(readDailyActivity(dailyUserId));
    const restoredLevel = readStartingLevel(dailyUserId);
    setStartingLevel(restoredLevel);
    setLearningLevel(restoredLevel ?? readLearningLevel(dailyUserId));
  }, [dailyUserId]);

  useEffect(() => {
    if (startingLevel === null) return;
    try {
      localStorage.setItem(startingLevelStorageKey(dailyUserId), String(startingLevel));
      localStorage.setItem(learningLevelStorageKey(dailyUserId), String(startingLevel));
    } catch {
      // The selected route remains available for this session if storage is blocked.
    }
  }, [dailyUserId, startingLevel]);

  // Keep memory isolated per account. A malformed or unsupported cloud snapshot
  // blocks writes rather than being interpreted as an empty state.
  useEffect(() => {
    if (authLoading) return;
    if (!CLOUD_MEMORY_SYNC_ENABLED) {
      setMemoryOwnerId(user?.uid ?? "guest");
      setMemoryState(loadMemoryState(user?.uid ?? null));
      setMemoryCloudReady(false);
      setMemoryCloudStatus("local");
      return;
    }

    const storageUserId = user?.uid ?? null;
    const ownerId = user?.uid ?? "guest";
    setMemoryOwnerId(ownerId);
    setMemoryState(loadMemoryState(storageUserId));
    setMemoryCloudReady(!user);
    setMemoryCloudStatus(user ? "loading" : "local");

    if (!user) return;

    let cancelled = false;
    const loadCloudMemory = async () => {
      try {
        const memoryRef = doc(db, "users", user.uid, "memory", "current");
        const snapshot = await getDoc(memoryRef);
        const remoteState = snapshot.exists()
          ? parseCloudMemoryState(snapshot.data())
          : EMPTY_MEMORY_STATE;
        const latestLocalState = loadMemoryState(user.uid);
        const mergedState = mergeMemoryStates(latestLocalState, remoteState);

        if (cancelled) return;
        setMemoryState(mergedState);
        saveMemoryState(user.uid, mergedState);
        setMemoryCloudReady(true);
        setMemoryCloudStatus(snapshot.exists() ? "saved" : "pending");
      } catch (error) {
        if (cancelled) return;
        console.error("ALIFLY: cloud memory load failed; local copy preserved", error);
        setMemoryCloudReady(false);
        setMemoryCloudStatus("error");
      }
    };

    void loadCloudMemory();
    return () => { cancelled = true; };
  }, [user?.uid, authLoading, memorySyncRetry]);

  useEffect(() => {
    if (memoryOwnerId !== dailyUserId) return;
    saveMemoryState(dailyUserId === "guest" ? null : dailyUserId, memoryState);
  }, [dailyUserId, memoryOwnerId, memoryState]);
  // Sync only after a successful cloud read. Transactions merge concurrent devices.
  useEffect(() => {
    if (!CLOUD_MEMORY_SYNC_ENABLED || !user || !memoryCloudReady || memoryOwnerId !== dailyUserId) return;
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      const payload = createCloudMemoryPayload(memoryState);
      if (!payload) {
        setMemoryCloudStatus("error");
        return;
      }
      setMemoryCloudStatus("saving");
      try {
        const memoryRef = doc(db, "users", user.uid, "memory", "current");
        const mergedState = await runTransaction(db, async (transaction) => {
          const snapshot = await transaction.get(memoryRef);
          const remoteState = snapshot.exists()
            ? parseCloudMemoryState(snapshot.data())
            : EMPTY_MEMORY_STATE;
          const latestState = mergeMemoryStates(memoryState, remoteState);
          const latestPayload = createCloudMemoryPayload(latestState);
          if (!latestPayload) throw new Error("Cloud memory exceeds safe Firestore limits.");
          transaction.set(memoryRef, { ...latestPayload, syncedAt: serverTimestamp() });
          return latestState;
        });
        if (cancelled) return;
        if (JSON.stringify(mergedState) !== JSON.stringify(memoryState)) {
          setMemoryState(mergedState);
          saveMemoryState(user.uid, mergedState);
        }
        setMemoryCloudStatus("saved");
      } catch (error) {
        if (cancelled) return;
        console.error("ALIFLY: cloud memory save failed; local copy preserved", error);
        setMemoryCloudStatus("error");
      }
    }, 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [user?.uid, memoryCloudReady, memoryOwnerId, dailyUserId, memoryState, memorySyncRetry]);


  useEffect(() => {
    if (!selectedStage) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        saveMemoryAssessmentRef.current();
        setSelectedStage(null);
        setSelectedLesson(null);
        setQuestionIndex(0);
        setSelectedAnswer(null);
                setCorrectAnswers(0);
        setLessonFinished(false);
        setReviewMode(false);
        setReviewMistakeIds([]);
        setExamMode(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedStage]);

  useEffect(() => {
    if (dailyUserId !== "guest" || progressOwnerId !== "guest") return;
    try { localStorage.setItem("alifly-completed-lessons", JSON.stringify(completedLessonIds)); } catch { /* Storage may be unavailable. */ }
  }, [completedLessonIds, dailyUserId, progressOwnerId]);

  useEffect(() => {
    if (dailyUserId !== "guest" || progressOwnerId !== "guest") return;
    try { localStorage.setItem("alifly-mistakes", JSON.stringify(mistakes)); } catch { /* Storage may be unavailable. */ }
  }, [mistakes, dailyUserId, progressOwnerId]);

  useEffect(() => {
    if (dailyUserId !== "guest" || progressOwnerId !== "guest") return;
    try { localStorage.setItem("alifly-streak", String(streak)); } catch { /* Storage may be unavailable. */ }
  }, [streak, dailyUserId, progressOwnerId]);

  useEffect(() => {
    if (dailyUserId !== "guest" || progressOwnerId !== "guest") return;
    try { localStorage.setItem("alifly-last-study-date", lastStudyDate); } catch { /* Storage may be unavailable. */ }
  }, [lastStudyDate, dailyUserId, progressOwnerId]);

  useEffect(() => {
    if (dailyUserId !== "guest" || progressOwnerId !== "guest") return;
    try { localStorage.setItem("alifly-stage-1-exam-passed", String(examPassed)); } catch { /* Storage may be unavailable. */ }
  }, [examPassed, dailyUserId, progressOwnerId]);

  // Keep a device-local, account-scoped snapshot so a signed-in learner can continue offline.
  useEffect(() => {
    if (!user || !cloudReady || progressOwnerId !== user.uid) return;
    writeProgressCache(user.uid, {
      completed_lesson_ids: completedLessonIds,
      mistakes,
      streak,
      last_study_date: lastStudyDate || null,
      exam_passed: examPassed,
      daily_goal: dailyGoal,
      daily_activity: dailyActivity,
      starting_level: startingLevel,
    });
  }, [user?.uid, cloudReady, progressOwnerId, completedLessonIds, mistakes, streak, lastStudyDate, examPassed, dailyGoal, dailyActivity, startingLevel]);

  // Resume only the failed sync operation when the browser reports that connectivity returned.
  useEffect(() => {
    if (!user || authLoading) return;

    const retryOnOnline = () => {
      const target = getCloudRetryTarget({
        userId: user.uid,
        cloudLoadSucceeded,
        status: cloudSaveStatus,
        isOnline: navigator.onLine,
      });

      if (target === "load") setCloudLoadRetryKey((current) => current + 1);
      if (target === "save") setCloudSaveRetryKey((current) => current + 1);
    };

    window.addEventListener("online", retryOnOnline);
    return () => window.removeEventListener("online", retryOnOnline);
  }, [user?.uid, authLoading, cloudLoadSucceeded, cloudSaveStatus]);

  // Load the signed-in learner's progress before allowing cloud writes.
  useEffect(() => {
    let cancelled = false;

    if (authLoading) return;

    if (!user) {
      setCloudReady(false);
      setCloudLoadSucceeded(false);
      setOfflineRecoveryConflict(false);
      setCloudSaveStatus("idle");
      // Restore the guest snapshot after sign-out; never expose the previous account's in-memory progress.
      setCompletedLessonIds(readCompletedLessons());
      setMistakes(readMistakes());
      setStreak(readNumber("alifly-streak"));
      setLastStudyDate(readLastStudyDate());
      setExamPassed(readBoolean("alifly-stage-1-exam-passed"));
      setDailyGoal(readDailyGoal("guest"));
      setDailyActivity(readDailyActivity("guest"));
      setStartingLevel(readStartingLevel("guest"));
      setLearningLevel(readLearningLevel("guest"));
      setProgressOwnerId("guest");
      return;
    }

    setCloudReady(false);
    setCloudLoadSucceeded(false);
    setOfflineRecoveryConflict(false);
    setCloudSaveStatus("loading");

    const restoreCachedProgress = (cached: NonNullable<ReturnType<typeof readProgressCache>>) => {
      setCompletedLessonIds(normalizeCompletedLessonIds(cached.completed_lesson_ids));
      setMistakes(cached.mistakes as Mistake[]);
      setStreak(cached.streak);
      setLastStudyDate(cached.last_study_date ?? "");
      setExamPassed(cached.exam_passed);
      setDailyGoal(cached.daily_goal);
      setDailyActivity({
        date: cached.daily_activity.date,
        lessonIds: normalizeDailyLessonIds(cached.daily_activity.lessonIds),
      });
      setStartingLevel(isLearningLevel(cached.starting_level) ? cached.starting_level : null);
      setLearningLevel(isLearningLevel(cached.starting_level) ? cached.starting_level : readLearningLevel(user.uid));
    };

    const loadProgress = async () => {
      let data: import("./lib/cloud-progress").CloudProgress | null = null;
      try {
        const { loadCloudProgress } = await import("./lib/cloud-progress");
        data = await loadCloudProgress(user.uid);
      } catch (error) {
        if (cancelled) return;
        console.error("ALIFLY: could not load cloud progress", error);
        // Keep this account's cache available offline, but do not treat it as a confirmed cloud read.
        const cached = readProgressCache(user.uid);
        if (cached) {
          restoreCachedProgress(cached);
          setProgressOwnerId(user.uid);
          setCloudReady(true);
        } else {
          setCompletedLessonIds([]);
          setMistakes([]);
          setStreak(0);
          setLastStudyDate("");
          setExamPassed(false);
          setDailyGoal(1);
          setDailyActivity({ date: "", lessonIds: [] });
          setStartingLevel(readStartingLevel(user.uid));
          setLearningLevel(readLearningLevel(user.uid));
        }
        setCloudLoadSucceeded(false);
        setOfflineRecoveryConflict(false);
        setCloudSaveStatus("error");
        return;
      }

      if (cancelled) return;

      const cached = readProgressCache(user.uid);
      if (data && cached) {
        // A successful network read does not authorize discarding a different local copy.
        // Preserve the device snapshot and pause writes until the conflict can be resolved.
        const comparison = migrateLegacyPair(
          withLegacyProgressDefaults(
            data as unknown as Record<string, unknown>,
            cached.starting_level,
          ),
          cached,
        );
        if (comparison.status !== "migrated" || comparison.localHasUnmergedProgress) {
          restoreCachedProgress(cached);
          setProgressOwnerId(user.uid);
          setCloudReady(true);
          setCloudLoadSucceeded(false);
          setOfflineRecoveryConflict(true);
          setCloudSaveStatus("error");
          return;
        }
      }

      if (data) {
        const restoredLevel = isLearningLevel(data.starting_level)
          ? data.starting_level
          : readStartingLevel(user.uid) ?? readStartingLevel("guest");
        setStartingLevel(restoredLevel);
        setLearningLevel(restoredLevel ?? readLearningLevel(user.uid));
        setCompletedLessonIds(normalizeCompletedLessonIds(data.completed_lesson_ids));
        setMistakes(Array.isArray(data.mistakes) ? data.mistakes as Mistake[] : []);
        setStreak(typeof data.streak === "number" && Number.isFinite(data.streak) ? data.streak : 0);
        setLastStudyDate(data.last_study_date ?? "");
        setExamPassed(Boolean(data.exam_passed));
        setDailyGoal(data.daily_goal === 2 || data.daily_goal === 3 ? data.daily_goal : 1);
        const cloudDailyActivity = data.daily_activity as DailyActivity | null;
        setDailyActivity(cloudDailyActivity && typeof cloudDailyActivity.date === "string" && Array.isArray(cloudDailyActivity.lessonIds)
          ? { date: cloudDailyActivity.date, lessonIds: normalizeDailyLessonIds(cloudDailyActivity.lessonIds) }
          : { date: "", lessonIds: [] });
      } else {
        const restoredLevel = cached?.starting_level && isLearningLevel(cached.starting_level)
          ? cached.starting_level
          : readStartingLevel(user.uid) ?? readStartingLevel("guest");
        setStartingLevel(restoredLevel);
        setLearningLevel(restoredLevel ?? readLearningLevel(user.uid));
        if (cached) {
          // A confirmed empty cloud document can safely be initialized from this account's local cache.
          restoreCachedProgress(cached);
        } else {
          // An empty/new account must never inherit guest or another account's local progress.
          setCompletedLessonIds([]);
          setMistakes([]);
          setStreak(0);
          setLastStudyDate("");
          setExamPassed(false);
          setDailyGoal(1);
          setDailyActivity({ date: "", lessonIds: [] });
        }
      }

      setProgressOwnerId(user.uid);
      setCloudReady(true);
      setCloudLoadSucceeded(true);
      setOfflineRecoveryConflict(false);
      setCloudSaveStatus(data ? "saved" : "pending");
    };

    void loadProgress();
    return () => { cancelled = true; };
  }, [user?.uid, authLoading, cloudLoadRetryKey]);

  // A local cache can make the workspace available, but cloud writes require a successful cloud read.
  useEffect(() => {
    // Do not write a previous account's in-memory state while the next account is loading.
    if (!user || !canSaveCloudProgress({
      userId: user.uid,
      progressOwnerId,
      cloudReady,
      cloudLoadSucceeded,
      authLoading,
    })) return;

    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setCloudSaveStatus("saving");
      try {
        const { saveCloudProgress } = await import("./lib/cloud-progress");
        await saveCloudProgress(user.uid, {
          completed_lesson_ids: completedLessonIds,
          mistakes,
          streak,
          last_study_date: lastStudyDate || null,
          exam_passed: examPassed,
          daily_goal: dailyGoal,
          daily_activity: dailyActivity,
          starting_level: startingLevel,
        });

        if (cancelled) return;
        setCloudSaveStatus("saved");
      } catch (error) {
        if (cancelled) return;
        console.error("ALIFLY: could not save cloud progress", error);
        setCloudSaveStatus("error");
      }
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [user?.uid, progressOwnerId, cloudReady, cloudLoadSucceeded, authLoading, completedLessonIds, mistakes, streak, lastStudyDate, examPassed, dailyGoal, dailyActivity, startingLevel, cloudSaveRetryKey]);


  const updateLearningLevel = (level: LearningLevel) => {
    setLearningLevel(level);
    setStartingLevel(level);
    try {
      localStorage.setItem(learningLevelStorageKey(dailyUserId), String(level));
      localStorage.setItem(startingLevelStorageKey(dailyUserId), String(level));
    } catch {
      // The selected route remains active for this session if storage is blocked.
    }
  };

  const openCurrentLearning = () => {
    const currentStageId = stageFourUnlocked ? 4 : stageThreeUnlocked ? 3 : stageTwoUnlocked ? 2 : 1;
    const stage = stages.find((item) => item.id === currentStageId) ?? stages[0];
    if (stage) {
      setSelectedStage(stage);
      setSelectedLesson(null);
    }
  };

  const closeStage = () => {
    if (appRoutePath === "/lessons/alif") navigate(`${appPrefix}/lessons`);
    saveCurrentMemoryAssessment();
    setSelectedStage(null);
    setSelectedLesson(null);
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReviewMode(false);
    setReviewMistakeIds([]);
    setExamMode(false);
  };

  const startLesson = (lesson: Lesson) => {
    savedMemoryAssessmentRef.current = null;
    const localizedLesson = localizeLessonContent(lesson, language);
    setSelectedLesson({ ...localizedLesson, questions: buildLessonQuestions(localizedLesson, language) });
    setLessonPhase("study");
    setShowAlphabetTips(false);
    setActiveLetterIndex(0);
    setActiveStudyCardIndex(0);
    setIsStudyCardRevealed(false);
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setTypedAnswer("");
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReviewMode(false);
    setReviewMistakeIds([]);
    setExamMode(false);
    if (lesson.id === 20 && appRoutePath !== "/lessons/alif") navigate(`${appPrefix}/lessons/alif`);
  };

  const startLearningLevel = (level: LearningLevel) => {
    const stage = level === 1 ? stages[0] : level === 2 ? stages[1] : level === 3 ? stages[2] : stages[3];
    const firstLesson = level === 1
      ? lessons[0]
      : level === 2
        ? stageTwoLessons[0]
        : level === 3
          ? stageThreeLessons[0]
          : stageFourLessons[0];

    setStartingLevel(level);
    setLearningLevel(level);
    try {
      localStorage.setItem(learningLevelStorageKey(dailyUserId), String(level));
      localStorage.setItem(startingLevelStorageKey(dailyUserId), String(level));
    } catch { /* The chosen level remains active for this session. */ }
    setShowLevelSettings(false);
    setSelectedStage(stage);
    startLesson(firstLesson);
  };

  const recordWordGameAnswer = (word: Word, correct: boolean) => {
    if (memoryOwnerId !== dailyUserId) return;
    const identity = createLessonMemoryIdentity(90, "word-game-" + word.arabic, true);
    const previous = memoryState.items.find((item) => item.id === identity.id) ?? createMemoryItem({
      id: identity.id,
      contentType: "word",
      contentId: identity.contentId,
      skill: "meaning",
    });
    const result = reviewMemoryItem(previous, {
      grade: correct ? "good" : "again",
      errorType: correct ? null : "meaning",
      usedHint: false,
    }, "word-game-event-" + identity.id + "-" + Date.now());
    setMemoryState((current) => appendReviewResult(current, result));
  };

  const answerQuestion = (answer: string) => {
    if (selectedAnswer !== null || !selectedLesson) return;
    setSelectedAnswer(answer);
    const question = selectedLesson.questions[questionIndex];
    const mistakeId = reviewMode
      ? reviewMistakeIds[questionIndex]
      : `${selectedLesson.id}:${question.prompt}${question.stimulus ? `:${question.stimulus}` : ""}`;
    const isCorrect = isCorrectAnswer(question, answer);

    if (isCorrect) {
      setCorrectAnswers((count) => count + 1);
    }

    if (mistakeId && !examMode) {
      setMistakes((current) => {
        const previous = current.find((item) => item.id === mistakeId);
        const card = updateReviewCard(
          previous,
          {
            id: mistakeId,
            // Preserve original lesson metadata when the question is replayed
            // inside the combined review lesson (whose temporary ID is 0).
            lessonId: previous?.lessonId ?? selectedLesson.id,
            lessonTitle: previous?.lessonTitle ?? selectedLesson.title,
            question: previous?.question ?? question,
          },
          isCorrect,
        );
        return [...current.filter((item) => item.id !== mistakeId), card];
      });
    }
  };

  const saveCurrentMemoryAssessment = () => {
    if (memoryOwnerId !== dailyUserId || !selectedLesson || selectedAnswer === null || examMode) return;
    const question = selectedLesson.questions[questionIndex];
    const mistakeId = reviewMode
      ? reviewMistakeIds[questionIndex]
      : `${selectedLesson.id}:${question.prompt}${question.stimulus ? `:${question.stimulus}` : ""}`;
    if (!mistakeId) return;
    const assessmentKey = `${selectedLesson.id}:${questionIndex}:${mistakeId}`;
    if (savedMemoryAssessmentRef.current === assessmentKey) return;
    savedMemoryAssessmentRef.current = assessmentKey;
    const sourceMistake = reviewMode ? mistakes.find((item) => item.id === mistakeId) : undefined;
    const sourceQuestion = sourceMistake?.question ?? question;
    const identity = createLessonMemoryIdentity(
      sourceMistake?.lessonId ?? selectedLesson.id,
      sourceMistake?.id ?? mistakeId,
      sourceQuestion.mode === "recall",
    );
    setMemoryState((current) => {
      const previous = current.items.find((item) => item.id === identity.id);
      const memoryItem = previous ?? createMemoryItem({
        ...identity,
        contentType: "lesson_question",
      });
      const reviewed = reviewMemoryItem(
        memoryItem,
        {
          grade: isCorrectAnswer(question, selectedAnswer) ? "good" : "again",
          errorType: isCorrectAnswer(question, selectedAnswer) ? null : "unknown",
        },
        `${identity.id}-${Date.now().toString(36)}-${current.recentEvents.length.toString(36)}`,
      );
      return appendReviewResult(current, reviewed);
    });
  };

  // Keep the latest assessment callback available to the Escape-key listener.
  saveMemoryAssessmentRef.current = saveCurrentMemoryAssessment;

  const nextQuestion = () => {
    if (!selectedLesson) return;
    saveCurrentMemoryAssessment();
    if (questionIndex === selectedLesson.questions.length - 1) {
      const checkpointPassed = examMode
        ? correctAnswers >= 8
        : hasPassedLesson(correctAnswers, selectedLesson.questions.length);

      if (examMode) {
        if (checkpointPassed && !examPassed) {
          setExamPassed(true);
        }
      } else if (!reviewMode && checkpointPassed) {
        setCompletedLessonIds((current) => current.includes(selectedLesson.id) ? current : [...current, selectedLesson.id]);
        const today = localDateKey();
        const existingIds = dailyActivity.date === today ? dailyActivity.lessonIds : [];
        const next: DailyActivity = {
          date: today,
          lessonIds: [...new Set([...existingIds, selectedLesson.id])],
        };
        setDailyActivity(next);
        try {
          localStorage.setItem(dailyActivityStorageKey(dailyUserId), JSON.stringify(next));
        } catch {
          // Daily progress remains available for this session if storage is blocked.
        }
      }

      if (!reviewMode && checkpointPassed) {
        const today = localDateKey();
        if (lastStudyDate !== today) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          setStreak((current) => lastStudyDate === localDateKey(yesterday) ? current + 1 : 1);
          setLastStudyDate(today);
        }
      }
      setLessonFinished(true);
      return;
    }
    setQuestionIndex((index) => index + 1);
    setSelectedAnswer(null);
    setTypedAnswer("");
  };

  const startExam = () => {
    if (firstStageCompletedCount < lessons.length) return;
    savedMemoryAssessmentRef.current = null;
    setSelectedStage(stages[0]);
    setSelectedLesson({
      id: 99,
      title: language === "en" ? "Final alphabet exam" : "Итоговый экзамен",
      goal: language === "en" ? "Check how well you remember the letters from the first stage." : "Проверь, насколько хорошо ты запомнил буквы первого этапа.",
      letters: [],
      questions: buildExamRecallQuestions(language),
    });
    setLessonPhase("practice");
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setTypedAnswer("");
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReviewMode(false);
    setReviewMistakeIds([]);
    setExamMode(true);
  };

  const retryLessonPractice = () => {
    if (!selectedLesson) return;
    savedMemoryAssessmentRef.current = null;
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setTypedAnswer("");
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReportOpen(false);
  };

  const continueLearningJourney = () => {
    if (!selectedLesson || !selectedStage) return;
    const lessonsByStage: Record<number, Lesson[]> = {
      1: lessons,
      2: stageTwoLessons,
      3: stageThreeLessons,
      4: stageFourLessons,
    };
    const stageLessons = lessonsByStage[selectedStage.id] ?? [];
    const currentIndex = stageLessons.findIndex((lesson) => lesson.id === selectedLesson.id);
    const nextLesson = currentIndex >= 0 ? stageLessons[currentIndex + 1] : undefined;

    if (nextLesson) {
      startLesson(nextLesson);
      return;
    }
    if (selectedStage.id === 1) {
      startExam();
      return;
    }
    if (selectedStage.id === 2 || selectedStage.id === 3) {
      const nextStage = stages.find((stage) => stage.id === selectedStage.id + 1);
      if (nextStage) {
        setSelectedLesson(null);
        setLessonFinished(false);
        setSelectedStage(nextStage);
      }
      return;
    }
    closeStage();
  };

  const memoryForCurrentUser = memoryOwnerId === dailyUserId ? memoryState : EMPTY_MEMORY_STATE;
  const memoryInsights = getMemoryInsights(memoryForCurrentUser);
  const dueMemoryItemIds = new Set(
    getDueMemoryItems(memoryForCurrentUser, Date.now(), Number.MAX_SAFE_INTEGER).map((item) => item.id),
  );
  const dueMistakes = mistakes.filter((item) => {
    const identity = createLessonMemoryIdentity(
      item.lessonId,
      item.id,
      item.question.mode === "recall",
    );
    const memoryItem = memoryForCurrentUser.items.find((candidate) => candidate.id === identity.id);
    // New cards follow MEMORY ENGINE scheduling; legacy cards keep their old due date.
    return memoryItem ? dueMemoryItemIds.has(memoryItem.id) : item.dueAt <= Date.now();
  });
  // Include cards marked difficult in MEMORY ENGINE, even when the legacy
  // mistake counter did not increase (for example, a learner chose "Again"
  // after a correct guess). Keep legacy-only cards in the same queue.
  const weakMistakes = mistakes.filter((item) => {
    const identity = createLessonMemoryIdentity(
      item.lessonId,
      item.id,
      item.question.mode === "recall",
    );
    const memoryItem = memoryForCurrentUser.items.find((candidate) => candidate.id === identity.id);
    return item.errorCount > 0 || (memoryItem?.lapseCount ?? 0) > 0;
  });

  const startWeakReview = () => {
    const weak = [...weakMistakes]
      .sort((a, b) => {
        const getWeaknessScore = (item: Mistake) => {
          const identity = createLessonMemoryIdentity(item.lessonId, item.id, item.question.mode === "recall");
          const memoryItem = memoryForCurrentUser.items.find((candidate) => candidate.id === identity.id);
          return item.errorCount + (memoryItem?.lapseCount ?? 0) * 2;
        };
        return getWeaknessScore(b) - getWeaknessScore(a);
      });
    if (weak.length === 0) return;
    savedMemoryAssessmentRef.current = null;
    setSelectedStage(stages[0]);
    setSelectedLesson({
      id: 0,
      title: "Слабые слова",
      goal: "Здесь собраны буквы и задания, в которых раньше были ошибки. Попробуй ответить самостоятельно.",
      letters: [],
      questions: weak.map((item) => item.question),
    });
    setLessonPhase("practice");
    setReviewMistakeIds(weak.map((item) => item.id));
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setTypedAnswer("");
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReviewMode(true);
    setExamMode(false);
  };

  const startReview = () => {
    const due = dueMistakes;
    if (due.length === 0) return;
    savedMemoryAssessmentRef.current = null;
    setSelectedStage(stages[0]);
    setSelectedLesson({
      id: 0,
      title: "Тренировка памяти",
      goal: "Повтори материал в нужный момент — так знания закрепляются надолго.",
      letters: [],
      questions: due.map((item) => item.question),
    });
    setLessonPhase("practice");
    setReviewMistakeIds(due.map((item) => item.id));
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setTypedAnswer("");
    setCorrectAnswers(0);
    setLessonFinished(false);
    setReviewMode(true);
    setExamMode(false);
  };

  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "ALIFLY — арабский язык с нуля | Уроки и практика",
      "/lessons": "Уроки арабского языка с нуля | ALIFLY",
      "/lessons/alif": "Алиф — первая буква арабского алфавита | ALIFLY",
      "/login": "Вход в аккаунт ALIFLY | Сохранение прогресса",
    };
    document.title = titles[appRoutePath] ?? titles["/"];
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute("content", appRoutePath === "/lessons"
        ? "Бесплатные уроки арабского языка: алфавит, восемь уроков основ чтения, первые слова и предложения, практика и повторение."
        : appRoutePath === "/lessons/alif"
          ? "Арабская буква Алиф: форма, название, произношение и первое упражнение в интерактивном уроке ALIFLY."
          : "Изучайте арабский язык с нуля вместе с ALIFLY: интерактивные уроки алфавита, произношение букв, огласовки, упражнения и отслеживание прогресса.");
    }

    if (isLessonsRoute && routeHandled.current !== appRoutePath) {
      if (routeHandled.current === "/lessons/alif") closeStage();
      routeHandled.current = appRoutePath;
      window.requestAnimationFrame(() => {
        document.getElementById("learning-path")?.scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    if (appRoutePath === "/" && routeHandled.current === "/lessons/alif") {
      routeHandled.current = "/";
      closeStage();
      return;
    }

    if (isAlifRoute && routeHandled.current !== appRoutePath) {
      routeHandled.current = appRoutePath;
      setSelectedStage(stages[0]);
      startLesson(lessons[0]);
    }
  }, [location.pathname]);

  const currentQuestion = selectedLesson?.questions[questionIndex];
  const currentQuestionCorrect = currentQuestion && selectedAnswer !== null
    ? isCorrectAnswer(currentQuestion, selectedAnswer)
    : false;

  useEffect(() => {
    if (selectedAnswer === null || !selectedLesson || lessonFinished) return;
    const timeoutId = window.setTimeout(() => nextQuestion(), 900);
    return () => window.clearTimeout(timeoutId);
  }, [selectedAnswer, questionIndex, selectedLesson?.id, lessonFinished]);

  const submitLessonReport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedLesson || !currentQuestion || reportStatus === "sending") return;
    setReportStatus("sending");
    try {
      const { submitCloudLessonReport } = await import("./lib/cloud-progress");
      await submitCloudLessonReport({
        category: reportCategory,
        description: reportDescription.trim(),
        lessonId: selectedLesson.id,
        lessonTitle: selectedLesson.title,
        questionIndex: questionIndex + 1,
        prompt: currentQuestion.prompt,
        stimulus: currentQuestion.stimulus ?? "",
        source: "lesson",
        status: "new",
      });
      setReportStatus("sent");
      setReportDescription("");
    } catch (error) {
      console.error("Не удалось отправить жалобу ALIFLY:", error);
      setReportStatus("error");
    }
  };
  const firstStageCompletedCount = lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  const stageTwoUnlocked = examPassed || (startingLevel !== null && startingLevel >= 2);
  const stageThreeUnlocked = stageTwoLessons.every((lesson) => completedLessonIds.includes(lesson.id)) || (startingLevel !== null && startingLevel >= 3);
  const stageFourUnlocked = stageThreeLessons.every((lesson) => completedLessonIds.includes(lesson.id)) || (startingLevel !== null && startingLevel >= 4) || (startingLevel === null && stageTwoLessons.every((lesson) => completedLessonIds.includes(lesson.id))) || stageFourLessons.some((lesson) => completedLessonIds.includes(lesson.id));
  const activeRoute = stageFourUnlocked
    ? { title: "диалогов", stageTitle: "Первые диалоги", lessons: stageFourLessons }
    : stageThreeUnlocked
      ? { title: "предложений", stageTitle: "Слова и первые предложения", lessons: stageThreeLessons }
      : stageTwoUnlocked
        ? { title: "огласовок", stageTitle: "Огласовки и чтение", lessons: stageTwoLessons }
        : { title: "алфавита", stageTitle: "Арабский алфавит", lessons };
  const activeRouteStageId = stageFourUnlocked ? 4 : stageThreeUnlocked ? 3 : stageTwoUnlocked ? 2 : 1;
  const activeRouteDisplayTitle = localizedStages.find((stage) => stage.id === activeRouteStageId)?.title ?? activeRoute.stageTitle;
  const selectedStageDisplay = selectedStage
    ? localizedStages.find((stage) => stage.id === selectedStage.id) ?? selectedStage
    : null;
  const activeRouteCompletedCount = activeRoute.lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  const activeRoutePercent = Math.round((activeRouteCompletedCount / activeRoute.lessons.length) * 100);
  const lessonsByStage: Record<number, Lesson[]> = {
    1: lessons,
    2: stageTwoLessons,
    3: stageThreeLessons,
    4: stageFourLessons,
  };
  const selectedStageLessons = selectedStage ? lessonsByStage[selectedStage.id] ?? [] : [];
  const selectedStageCompletedCount = selectedStageLessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  const selectedStageProgress = selectedStageLessons.length > 0
    ? Math.round((selectedStageCompletedCount / selectedStageLessons.length) * 100)
    : 0;
  const selectedStageUnlocked = selectedStage?.id === 1
    || (selectedStage?.id === 2 && stageTwoUnlocked)
    || (selectedStage?.id === 3 && stageThreeUnlocked)
    || (selectedStage?.id === 4 && stageFourUnlocked);
  const currentStageLessonIndex = selectedLesson && selectedStageLessons.length > 0
    ? selectedStageLessons.findIndex((lesson) => lesson.id === selectedLesson.id)
    : -1;
  const currentLessonPassed = selectedLesson
    ? hasPassedLesson(correctAnswers, selectedLesson.questions.length)
    : false;
  const currentLessonRequiredCorrect = selectedLesson
    ? getRequiredCorrectAnswers(selectedLesson.questions.length)
    : 0;
  const isLastLessonInStage = currentStageLessonIndex >= 0
    && currentStageLessonIndex === selectedStageLessons.length - 1;
  const continueJourneyLabel = !isLastLessonInStage
    ? t("nextLesson")
    : selectedStage?.id === 1
      ? t("takeExam")
      : selectedStage?.id === 4
        ? t("finishLearning")
        : t("openNextStage");
  const learningMapStages: LearningMapStage[] = [
    {
      ...localizedStages[0],
      completedLessons: firstStageCompletedCount,
      unlocked: true,
      passed: examPassed,
    },
    {
      ...localizedStages[1],
      completedLessons: stageTwoLessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length,
      unlocked: stageTwoUnlocked,
      passed: stageTwoLessons.every((lesson) => completedLessonIds.includes(lesson.id)),
    },
    {
      ...localizedStages[2],
      completedLessons: stageThreeLessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length,
      unlocked: stageThreeUnlocked,
      passed: stageThreeLessons.every((lesson) => completedLessonIds.includes(lesson.id)),
    },
    {
      ...localizedStages[3],
      completedLessons: stageFourLessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length,
      unlocked: stageFourUnlocked,
      passed: stageFourLessons.every((lesson) => completedLessonIds.includes(lesson.id)),
    },
  ];
  const learningMapCurrentStageId = stages.find((stage) => stage.title === activeRoute.stageTitle)?.id ?? 1;
  const learningAchievements: LearningAchievement[] = [
    {
      id: "first-lesson",
      icon: "✦",
      title: t("firstStepTitle"),
      description: t("firstStepDescription"),
      unlocked: completedLessonIds.length > 0,
    },
    {
      id: "alphabet",
      icon: "ا",
      title: t("alphabetTitle"),
      description: t("alphabetDescription"),
      unlocked: examPassed,
    },
    {
      id: "reading",
      icon: "َ",
      title: t("readingTitle"),
      description: t("readingDescription"),
      unlocked: learningMapStages[1].passed,
    },
    {
      id: "vocabulary",
      icon: "ك",
      title: t("wordsTitle"),
      description: t("wordsDescription"),
      unlocked: learningMapStages[2].passed,
    },
    {
      id: "dialogues",
      icon: "م",
      title: t("dialogueTitle"),
      description: t("dialogueDescription"),
      unlocked: learningMapStages[3].passed,
    },
  ];

  if (authLoading || progressOwnerId !== dailyUserId) {
    return <RouteLoadingExperience />;
  }

  return (
    <main className="app app-workspace">
      <aside className="app-sidebar" aria-label={t("mainNavigation")}>
        <a className="sidebar-brand" href={import.meta.env.BASE_URL} aria-label={`ALIFLY — ${t("home")}`}>
          <span className="sidebar-brand-mark">ا</span>
          <span>ALIFLY</span>
        </a>
        <span className="sidebar-caption">{t("arabicFromZero")}</span>
        <div className="sidebar-divider" />
        <nav className="sidebar-nav" aria-label={t("mainNavigation")}>
          <button type="button" className={activeView === "home" ? "is-active" : ""} onClick={() => setActiveView("home")} aria-current={activeView === "home" ? "page" : undefined}><span><WorkspaceNavIcon name="home" /></span>{t("home")}</button>
          <button type="button" className={activeView === "learning" ? "is-active" : ""} onClick={() => setActiveView("learning")} aria-current={activeView === "learning" ? "page" : undefined}><span><WorkspaceNavIcon name="book" /></span>{t("lessons")}</button>
          <button type="button" className={activeView === "practice" ? "is-active" : ""} onClick={() => setActiveView("practice")} aria-current={activeView === "practice" ? "page" : undefined}><span><WorkspaceNavIcon name="repeat" /></span>{t("practice")}</button>
          <a className="sidebar-directions-link" href={import.meta.env.BASE_URL}><span><WorkspaceNavIcon name="compass" /></span>{t("allDirections")}</a>
        </nav>
        <div className="sidebar-divider sidebar-divider-lower" />
        <button type="button" className={activeView === "about" ? "sidebar-about is-active" : "sidebar-about"} onClick={() => setActiveView("about")} aria-current={activeView === "about" ? "page" : undefined}><span><WorkspaceNavIcon name="info" /></span>{t("about")}</button>
        <div className="sidebar-project-note"><strong>{t("openProject")}</strong><span>{t("freeNoAds")}</span></div>
      </aside>

      <div className="app-main">
        <header className={`workspace-topbar${isTopbarHidden ? " is-scroll-hidden" : ""}`}>
          <span className="workspace-current-title">{{ home: t("home"), learning: t("lessons"), practice: t("practice"), progress: t("results"), about: t("about") }[activeView]}</span>
          <div className="topbar-right">
            <LanguageSwitcher />
            <span className={streak > 0 ? "streak is-active" : "streak"} aria-label={`${streak} ${t("streak")}`}>
              <span className="streak-icon" aria-hidden="true">🔥</span>
              <span className="streak-count">{streak}</span>
            </span>
            <AuthLauncher cloudStatus={cloudSaveStatus} onChangeLevel={() => setShowLevelSettings(true)} suppressInitialPrompt={showLevelSettings || selectedLesson !== null || !hasDailyGoalChoice(dailyUserId)} openOnMount={isLoginRoute} onClose={() => { if (isLoginRoute) navigate(appPrefix || "/"); }} />
          </div>
        </header>

      {language === "en" && <p className="i18n-content-notice" role="note">{t("contentRussianNotice")}</p>}

      {showSettings && (
        <div className="alifly-settings-backdrop" onClick={() => setShowSettings(false)}>
          <section className="alifly-settings-panel" role="dialog" aria-modal="true" aria-labelledby="alifly-settings-title" onClick={(event) => event.stopPropagation()}>
            <button className="alifly-settings-close" type="button" onClick={() => setShowSettings(false)} aria-label={t("closeSettings")}>×</button>
            <span className="section-label">{t("personalSettings")}</span>
            <h2 id="alifly-settings-title">{t("settingsTitle")}</h2>
            <div className="settings-group">
              <h3>{t("myArabicLevel")}</h3>
              <p>{t("settingsDescription")}</p>
              <div className="settings-level-list" role="group" aria-label={t("myArabicLevel")}>
                <button type="button" className={learningLevel === 1 ? "settings-level is-active" : "settings-level"} aria-pressed={learningLevel === 1} onClick={() => updateLearningLevel(1)}><strong>{t("level1Title")}</strong><span>{t("level1Description")}</span></button>
                <button type="button" className={learningLevel === 2 ? "settings-level is-active" : "settings-level"} aria-pressed={learningLevel === 2} onClick={() => updateLearningLevel(2)}><strong>{t("level2Title")}</strong><span>{t("level2Description")}</span></button>
                <button type="button" className={learningLevel === 3 ? "settings-level is-active" : "settings-level"} aria-pressed={learningLevel === 3} onClick={() => updateLearningLevel(3)}><strong>{t("level3Title")}</strong><span>{t("level3Description")}</span></button>
                <button type="button" className={learningLevel === 4 ? "settings-level is-active" : "settings-level"} aria-pressed={learningLevel === 4} onClick={() => updateLearningLevel(4)}><strong>{t("level4Title")}</strong><span>{t("level4Description")}</span></button>
                <button type="button" className="level-diagnostic-button" onClick={() => setShowLevelSettings(true)}>{t("runDiagnostic")}</button>
              </div>
            </div>
            <button className="settings-done-button" type="button" onClick={() => setShowSettings(false)}>{t("done")}</button>
          </section>
        </div>
      )}

      {showLevelSettings && (
        <LevelPlacement
          currentLevel={startingLevel}
          onSelectLevel={startLearningLevel}
          onClose={() => setShowLevelSettings(false)}
        />
      )}

      {activeView === "home" && (
        <div className="workspace-content home-screen">
          <section className="workspace-heading">
            <span className="workspace-eyebrow">{t("homeEyebrow")}</span>
            <h1>{t("homeTitle")}</h1>
            <p>{t("homeDescription")}</p>
          </section>

          <section className="continue-learning-panel">
            <span className="panel-kicker">{t("continueLearning")}</span>
            <div className="continue-learning-row">
              <div>
                <h2>{activeRouteDisplayTitle}</h2>
                <p>{localizeLessonContent(activeRoute.lessons.find((lesson) => !completedLessonIds.includes(lesson.id)) ?? activeRoute.lessons[0], language).title} · {activeRouteCompletedCount} / {activeRoute.lessons.length} {t("lessonUnit")}</p>
              </div>
              <button className="workspace-primary-button" type="button" onClick={openCurrentLearning}>{t("continueButton")}</button>
            </div>
            <div className="workspace-progress-track" role="progressbar" aria-label={t("currentRoute")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeRoutePercent}><span style={{ width: `${activeRoutePercent}%` }} /></div>
            <button type="button" className="workspace-text-button workspace-results-link" onClick={() => setActiveView("progress")}>{t("resultsLink")} <span aria-hidden="true">→</span></button>
          </section>

          <section className="workspace-quick-actions" aria-label={t("quickAccess")}>
            <button type="button" onClick={() => setActiveView("practice")}><strong>{t("flashcards")}</strong><span>{t("flashcardsDescription")}</span></button>
            <button type="button" onClick={() => setActiveView("practice")}><strong>{t("test")}</strong><span>{t("testDescription")}</span></button>
            <button type="button" onClick={() => { setActiveView("practice"); setShowWordGame(true); }}><strong>{t("gamePractice")}</strong><span>{t("gamePracticeDescription")}</span></button>
          </section>

          <section className="workspace-route-preview">
            <div className="workspace-section-heading">
              <div><span className="workspace-eyebrow">{t("yourRoute")}</span><h2>{t("readingPath")}</h2><p>{t("sequentialStages")}</p></div>
              <button type="button" className="workspace-text-button" onClick={() => setActiveView("learning")}>{t("allStages")} <span aria-hidden="true">→</span></button>
            </div>
            <div className="workspace-stage-preview">
              {localizedStages.slice(0, 3).map((stage) => (
                <button key={stage.id} type="button" onClick={() => { setActiveView("learning"); setSelectedStage(stage); setSelectedLesson(null); }}>
                  <strong>0{stage.id} · {stage.title}</strong>
                  <span>{stage.description}</span>
                </button>
              ))}
            </div>
          </section>
          <button type="button" className="workspace-about-shortcut" onClick={() => setActiveView("about")}>{t("aboutAlifly")} <span aria-hidden="true">→</span></button>
        </div>
      )}

      {activeView === "learning" && (
        <div className="workspace-content">
          <section className="workspace-heading">
            <span className="workspace-eyebrow">{t("learningEyebrow")}</span>
            <h1>{t("learningTitle")}</h1>
            <p>{t("learningDescription")}</p>
          </section>
          <LearningMap
            language={language}
            stages={learningMapStages}
            currentStageId={learningMapCurrentStageId}
            achievements={learningAchievements}
            onSelectStage={(stageId) => {
              const stage = localizedStages.find((item) => item.id === stageId);
              if (!stage) return;
              setSelectedStage(stage);
              setSelectedLesson(null);
            }}
          />
          <section className="workspace-method-card" aria-label={t("useful")}>
            <span className="workspace-eyebrow">{t("useful")}</span>
            <div className="alphabet-tips">
              <button className="alphabet-tips-toggle" type="button" aria-expanded={showAlphabetTips} onClick={() => setShowAlphabetTips((value) => !value)}>
                <span>{t("letterTipsTitle")}</span><span aria-hidden="true">{showAlphabetTips ? "−" : "+"}</span>
              </button>
              {showAlphabetTips && (
                <div className="alphabet-tips-content">
                  <p><strong>1. {t("tipWrite")}</strong> {t("tipWriteDescription")}</p>
                  <p><strong>2. {t("tipPronounce")}</strong> {t("tipPronounceDescription")}</p>
                  <p><strong>3. {t("tipTrain")}</strong> {t("tipTrainDescription")}</p>
                  <p><strong>4. {t("tipRepeat")}</strong> {t("tipRepeatDescription")}</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {activeView === "practice" && (
        <div className="workspace-content">
          <section className="workspace-heading">
            <span className="workspace-eyebrow">{t("practiceEyebrow")}</span>
            <h1>{t("practiceTitle")}</h1>
            <p>{t("practiceDescription")}</p>
          </section>
          <div className="workspace-practice-grid">
            <button type="button" onClick={openCurrentLearning}><strong>{t("repeatLetters")}</strong><span>{t("repeatLettersDescription")}</span></button>
            <button type="button" onClick={openCurrentLearning}><strong>{t("answerChoice")}</strong><span>{t("answerChoiceDescription")}</span></button>
            <button type="button" onClick={startReview} disabled={dueMistakes.length === 0}><strong>{t("mistakeReview")}</strong><span>{dueMistakes.length > 0 ? `${dueMistakes.length} ${t("mistakesAwaiting")}` : t("noExercisesToReview")}</span></button>
          </div>
          {weakMistakes.length > 0 && <button type="button" className="workspace-secondary-button workspace-weak-review" onClick={startWeakReview}>{t("repeatDifficult")} · {weakMistakes.length}</button>}
          <button type="button" className="workspace-game-toggle" onClick={() => setShowWordGame((visible) => !visible)}>{showWordGame ? t("hideGame") : t("openGame")}</button>
          {showWordGame && (
            <Suspense fallback={<div className="workspace-practice-game" role="status">{t("loadingExercises")}</div>}>
              <div className="workspace-practice-game"><WordGame onAnswer={recordWordGameAnswer} /></div>
            </Suspense>
          )}
          <div className="workspace-practice-note"><strong>{t("practiceAdviceTitle")}</strong> {t("practiceAdvice")}</div>
        </div>
      )}

      {activeView === "progress" && (
        <div className="workspace-content">
          <section className="workspace-heading">
            <span className="workspace-eyebrow">{t("progressEyebrow")}</span>
            <h1>{t("progressTitle")}</h1>
            <p>{t("progressDescription")}</p>
          </section>
          <section className="workspace-progress-panel">
            <div className="workspace-progress-title"><div><span className="panel-kicker">{t("currentRoute")}</span><h2>{activeRouteDisplayTitle}</h2></div><strong>{activeRoutePercent}%</strong></div>
            <p>{activeRouteCompletedCount} / {activeRoute.lessons.length} {t("lessonsCompleted")}</p>
            <div className="workspace-progress-track" role="progressbar" aria-label={t("routeProgressLabel")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeRoutePercent}><span style={{ width: `${activeRoutePercent}%` }} /></div>
          </section>
          <div className="workspace-stat-grid">
            <div><strong>{completedLessonIds.length}</strong><span>{t("lessonsCompleted")}</span></div>
            <div><strong>{memoryInsights.totalItems}</strong><span>{t("rememberedCards")}</span></div>
            <div><strong>{memoryInsights.accuracyPercent}%</strong><span>{t("accuracy")}</span></div>
            <div><strong>{streak}</strong><span>{t("streak")}</span></div>
          </div>
          {user && (
            <p className="memory-next-review" role="status" aria-live="polite">
              {memoryCloudStatus === "loading" && t("loadingMemory")}
              {memoryCloudStatus === "pending" && t("preparingSync")}
              {memoryCloudStatus === "saving" && t("savingSchedule")}
              {memoryCloudStatus === "saved" && t("memorySynced")}
              {memoryCloudStatus === "error" && (
                <>{t("memorySyncFailed")}{" "}
                  <button className="review-button" type="button" onClick={() => setMemorySyncRetry((attempt) => attempt + 1)}>{t("retry")}</button>
                </>
              )}
            </p>
          )}

          <section className="workspace-attention-panel">
            <div><span className="panel-kicker">{t("reviewSection")}</span><h2>{t("attention")}</h2><p>{dueMistakes.length > 0 ? `${dueMistakes.length} ${t("dueTasks")}` : t("nothingDue")}</p></div>
            <button className="workspace-secondary-button" type="button" onClick={startReview} disabled={dueMistakes.length === 0}>{t("startReview")}</button>
          </section>
        </div>
      )}

      {activeView === "about" && (
        <div className="workspace-content">
          <section className="workspace-heading">
            <span className="workspace-eyebrow">{t("aboutEyebrow")}</span>
            <h1>{t("aboutTitle")}</h1>
            <p>{t("aboutDescription")}</p>
          </section>
          <section className="workspace-about-panel">
            <h2>{t("missionTitle")}</h2>
            <p>{t("missionDescription")}</p>
            <a href="https://t.me/tribute/app?startapp=g6Qg" target="_blank" rel="noopener noreferrer">{t("supportProject")} <span aria-hidden="true">↗</span></a>
          </section>
          <div className="workspace-about-values"><div><strong>{t("freeFeature")}</strong><span>{t("freeFeatureDescription")}</span></div><div><strong>{t("sequentialFeature")}</strong><span>{t("sequentialFeatureDescription")}</span></div><div><strong>{t("beginnersFeature")}</strong><span>{t("beginnersFeatureDescription")}</span></div></div>
        </div>
      )}

      {seoNavigationVariant && <SeoResourceNavigation variant={seoNavigationVariant} />}

      <nav className="mobile-bottom-nav" aria-label={t("mobileNavigation")}>
        <button type="button" className={activeView === "home" ? "is-active" : ""} onClick={() => setActiveView("home")} aria-current={activeView === "home" ? "page" : undefined}><span><WorkspaceNavIcon name="home" /></span>{t("home")}</button>
        <button type="button" className={activeView === "learning" ? "is-active" : ""} onClick={() => setActiveView("learning")} aria-current={activeView === "learning" ? "page" : undefined}><span><WorkspaceNavIcon name="book" /></span>{t("lessons")}</button>
        <button type="button" className={activeView === "practice" ? "is-active" : ""} onClick={() => setActiveView("practice")} aria-current={activeView === "practice" ? "page" : undefined}><span><WorkspaceNavIcon name="repeat" /></span>{t("practice")}</button>
        <a className="mobile-directions-link" href={import.meta.env.BASE_URL}><span><WorkspaceNavIcon name="compass" /></span>{t("allDirections")}</a>
      </nav>

      {selectedStage && (
        <div className="modal-backdrop" onClick={closeStage}>
          <section className={`stage-modal ${selectedLesson ? "lesson-modal" : ""}`} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="stage-modal-title">
            <button className="modal-close" onClick={closeStage} aria-label={t("close")}>×</button>

            {!selectedLesson ? (
              <>
                <div className="modal-icon">{selectedStageDisplay?.icon ?? selectedStage.icon}</div>
                <span className="section-label">{t("stageLabel")} {selectedStage.id}</span>
                <h2 id="stage-modal-title">{selectedStageDisplay?.title ?? selectedStage.title}</h2>
                <p>{selectedStageDisplay?.description ?? selectedStage.description}</p>
                {selectedStageUnlocked && selectedStageLessons.length > 0 && (
                  <div className="learning-stage-summary">
                    <div className="learning-stage-summary-top">
                      <span>{t("stageProgressLabel")}</span>
                      <strong>{selectedStageCompletedCount} / {selectedStageLessons.length}</strong>
                    </div>
                    <div className="learning-stage-summary-track" role="progressbar" aria-label={t("stageProgressLabel")} aria-valuemin={0} aria-valuemax={selectedStageLessons.length} aria-valuenow={selectedStageCompletedCount}>
                      <span style={{ width: selectedStageProgress + "%" }} />
                    </div>
                    <p>{t("passThresholdHint").replace("{percent}", String(LESSON_PASS_PERCENT))}</p>
                  </div>
                )}
                {selectedStage.id === 2 && stageTwoUnlocked ? (
                  <div className="lesson-picker">
                    <p className="modal-note">{t("stage2PickerIntro").replace("{percent}", String(LESSON_PASS_PERCENT))}</p>
                    {stageTwoLessons.map((lesson) => {
                      const displayLesson = localizeLessonContent(lesson, language);
                      const isOpen = lesson.id === 6 || completedLessonIds.includes(lesson.id - 1);
                      const isCompleted = completedLessonIds.includes(lesson.id);
                      return (
                        <button key={lesson.id} className={isCompleted ? "lesson-pick lesson-pick-done" : "lesson-pick"} disabled={!isOpen} onClick={() => startLesson(lesson)}>
                          <span className="lesson-pick-number">{isCompleted ? "✓" : String(lesson.id - 5).padStart(2, "0")}</span>
                          <span className="lesson-pick-text"><strong>{displayLesson.title}</strong><small>{t("examplesAndTasks").replace("{examples}", String(lesson.letters.length)).replace("{tasks}", String(lesson.questions.length))}</small></span>
                          <span className="lesson-pick-state">{isCompleted ? t("lessonCompletedLabel") : isOpen ? t("lessonStartLabel") : "🔒"}</span>
                        </button>
                      );
                    })}
                    <p className="local-progress-note">{t("deviceProgressNote")}</p>
                  </div>
                ) : selectedStage.id === 3 && stageThreeUnlocked ? (
                  <div className="lesson-picker">
                    <p className="modal-note">{t("stage3PickerIntro").replace("{percent}", String(LESSON_PASS_PERCENT))}</p>
                    {stageThreeLessons.map((lesson, index) => {
                      const displayLesson = localizeLessonContent(lesson, language);
                      const previousLesson = index > 0 ? stageThreeLessons[index - 1] : undefined;
                      const isOpen = index === 0 || (previousLesson !== undefined && completedLessonIds.includes(previousLesson.id));
                      const isCompleted = completedLessonIds.includes(lesson.id);
                      return (
                        <button key={lesson.id} className={"lesson-pick " + (isCompleted ? "lesson-pick-done" : "")} disabled={!isOpen} onClick={() => startLesson(lesson)}>
                          <span className="lesson-pick-number">{isCompleted ? "✓" : String(index + 1).padStart(2, "0")}</span>
                          <span className="lesson-pick-text">
                            <strong>{displayLesson.title}</strong>
                            <small>{t("cardsAndTasks").replace("{cards}", String(lesson.studyCards?.length ?? 0)).replace("{tasks}", String(lesson.questions.length))}</small>
                          </span>
                          <span className="lesson-pick-state">{isCompleted ? t("lessonCompletedLabel") : isOpen ? t("lessonStartLabel") : "🔒"}</span>
                        </button>
                      );
                    })}
                    <p className="local-progress-note">{t("stage3ProgressNote")}</p>
                  </div>
                ) : selectedStage.id === 4 && stageFourUnlocked ? (
                  <div className="lesson-picker">
                    <p className="modal-note">{t("stage4PickerIntro").replace("{percent}", String(LESSON_PASS_PERCENT))}</p>
                    {stageFourLessons.map((lesson, index) => {
                      const displayLesson = localizeLessonContent(lesson, language);
                      const previousLesson = index > 0 ? stageFourLessons[index - 1] : undefined;
                      const isOpen = index === 0 || (previousLesson !== undefined && completedLessonIds.includes(previousLesson.id));
                      const isCompleted = completedLessonIds.includes(lesson.id);
                      return (
                        <button key={lesson.id} className={"lesson-pick " + (isCompleted ? "lesson-pick-done" : "")} disabled={!isOpen} onClick={() => startLesson(lesson)}>
                          <span className="lesson-pick-number">{isCompleted ? "✓" : String(index + 1).padStart(2, "0")}</span>
                          <span className="lesson-pick-text">
                            <strong>{displayLesson.title}</strong>
                            <small>{t("phrasesAndTasks").replace("{phrases}", String(lesson.studyCards?.length ?? 0)).replace("{tasks}", String(lesson.questions.length))}</small>
                          </span>
                          <span className="lesson-pick-state">{isCompleted ? t("lessonCompletedLabel") : isOpen ? t("lessonStartLabel") : "🔒"}</span>
                        </button>
                      );
                    })}
                    <p className="local-progress-note">{t("stage4ProgressNote")}</p>
                  </div>
) : selectedStage.id === 1 ? (
                  <div className="lesson-picker">
                    <p className="modal-note">{t("stage1PickerIntro").replace("{percent}", String(LESSON_PASS_PERCENT))}</p>
                    {lessons.map((lesson) => {
                      const displayLesson = localizeLessonContent(lesson, language);
                      const lessonPosition = lessons.findIndex((item) => item.id === lesson.id);
                      const previousLesson = lessonPosition > 0 ? lessons[lessonPosition - 1] : undefined;
                      const isOpen = lessonPosition === 0 || (previousLesson !== undefined && completedLessonIds.includes(previousLesson.id));
                      const isCompleted = completedLessonIds.includes(lesson.id);
                      return (
                        <button key={lesson.id} className={`lesson-pick ${isCompleted ? "lesson-pick-done" : ""}`} disabled={!isOpen} onClick={() => startLesson(lesson)}>
                          <span className="lesson-pick-number">{isCompleted ? "✓" : String(lessonPosition + 1).padStart(2, "0")}</span>
                          <span className="lesson-pick-text"><strong>{displayLesson.title}</strong><small>{t("lettersAndTasks").replace("{letters}", String(lesson.letters.length)).replace("{tasks}", String(buildLessonQuestions(lesson).length))}</small></span>
                          <span className="lesson-pick-state">{isCompleted ? t("lessonCompletedLabel") : isOpen ? t("lessonStartLabel") : "🔒"}</span>
                        </button>
                      );
                    })}
                    <button className={`exam-pick ${examPassed ? "exam-pick-passed" : ""}`} type="button" onClick={startExam} disabled={firstStageCompletedCount < lessons.length}>
                      <span className="exam-pick-mark">{examPassed ? "✓" : "10"}</span>
                      <span className="lesson-pick-text"><strong>{t("examTitle")}</strong><small>{examPassed ? t("examPassedLabel") : t("examRequirement")}</small></span>
                      <span className="lesson-pick-state">{examPassed ? t("lessonCompletedLabel") : firstStageCompletedCount === lessons.length ? t("lessonStartLabel") : t("lessonLockedLabel").replace("{count}", String(lessons.length))}</span>
                    </button>
                    <p className="local-progress-note">{t("deviceProgressNote")}</p>
                  </div>
                ) : (
                  <p className="locked-message">{t("stageLockedMessage")}</p>
                )}
              </>
            ) : lessonPhase === "study" && !examMode && !reviewMode ? (
              <div className="lesson-study">
                <div className="lesson-topline">
                  <span className="section-label">{t("studyEyebrow")}</span>
                  <span className="lesson-step">{t("studyItemCount").replace("{count}", String(selectedLesson.studyCards?.length ?? selectedLesson.letters.length))}</span>
                </div>
                <h2 id="stage-modal-title">{selectedLesson.title}</h2>
                <p className="lesson-intro">{selectedLesson.goal}</p>
                <p className="study-guidance">
                  {selectedLesson.studyCards
                    ? t("studyGuidanceWords")
                    : t("studyGuidanceLetters")}
                </p>
                {selectedLesson.studyCards ? (
                  (() => {
                    const cards = selectedLesson.studyCards ?? [];
                    const card = cards[activeStudyCardIndex];
                    if (!card || cards.length === 0) return null;
                    return (
                      <div className="study-phrase-deck">
                        <div className="study-phrase-deck-progress">
                          <span>{t("studyCardCounter").replace("{current}", String(activeStudyCardIndex + 1)).replace("{total}", String(cards.length))}</span>
                          <div
                            className="study-phrase-deck-track"
                            role="progressbar"
                            aria-label={t("studyCardProgressLabel")}
                            aria-valuemin={0}
                            aria-valuemax={cards.length}
                            aria-valuenow={activeStudyCardIndex + 1}
                          >
                            <span style={{ width: `${((activeStudyCardIndex + 1) / cards.length) * 100}%` }} />
                          </div>
                        </div>
                        <article className={`study-phrase-card study-phrase-card-single ${isStudyCardRevealed ? "is-revealed" : ""}`}>
                          <span className="study-phrase-card-kicker">{t("arabicWordPhraseKicker")}</span>
                          <strong className="study-phrase-arabic" lang="ar" dir="rtl">{card.arabic}</strong>
                          {isStudyCardRevealed ? (
                            <>
                              <span className="study-phrase-transliteration">{card.transliteration}</span>
                              <span className="study-phrase-translation">{card.translation}</span>
                              {card.note && <small>{card.note}</small>}
                            </>
                          ) : (
                            <p className="study-phrase-hidden-hint">{t("studyHiddenHint")}</p>
                          )}
                          <button
                            className="study-card-reveal"
                            type="button"
                            onClick={() => setIsStudyCardRevealed((value) => !value)}
                            aria-pressed={isStudyCardRevealed}
                          >{isStudyCardRevealed ? t("hideAnswer") : t("showAnswer")}</button>
                        </article>
                        <div className="study-phrase-navigation">
                          <button
                            className="study-phrase-nav-button"
                            type="button"
                            disabled={activeStudyCardIndex === 0}
                            onClick={() => {
                              setActiveStudyCardIndex((current) => Math.max(0, current - 1));
                              setIsStudyCardRevealed(false);
                            }}
                          >{t("previousCard")}</button>
                          <span>{activeStudyCardIndex + 1} / {cards.length}</span>
                          <button
                            className="study-phrase-nav-button"
                            type="button"
                            disabled={activeStudyCardIndex === cards.length - 1}
                            onClick={() => {
                              setActiveStudyCardIndex((current) => Math.min(cards.length - 1, current + 1));
                              setIsStudyCardRevealed(false);
                            }}
                          >{t("nextCard")}</button>
                        </div>
                      </div>
                    );
                  })()                ) : (
                  <>
                    {(() => {
                      const letter = selectedLesson.letters[activeLetterIndex];
                      if (!letter) return null;
                      const moveLetter = (direction: -1 | 1) => {
                        setLetterSwipeDirection(direction > 0 ? "left" : "right");
                        setActiveLetterIndex((current) => Math.max(0, Math.min(selectedLesson.letters.length - 1, current + direction)));
                      };
                      return (
                        <div className="alphabet-flashcards">
                          {showSwipeHint && (
                            <div
                              className="letter-swipe-hint"
                              role="status"
                              onAnimationEnd={(event) => {
                                if (event.target !== event.currentTarget) return;
                                setShowSwipeHint(false);
                                try { localStorage.setItem("alifly-swipe-hint-seen", "1"); } catch { /* The hint remains one-time for this session. */ }
                              }}
                            >
                              <span>{t("swipeLeft")}</span>
                              <span className="letter-swipe-hand" aria-hidden="true">👈</span>
                            </div>
                          )}
                          <div
                            key={letter.character}
                            className={`letter-flashcard letter-flashcard-swipe-${letterSwipeDirection}`}
                            onTouchStart={(event) => {
                              letterTouchStartX.current = event.touches[0]?.clientX ?? null;
                            }}
                            onTouchEnd={(event) => {
                              if (letterTouchStartX.current === null) return;
                              const endX = event.changedTouches[0]?.clientX;
                              const delta = typeof endX === "number" ? endX - letterTouchStartX.current : 0;
                              letterTouchStartX.current = null;
                              if (Math.abs(delta) > 45) moveLetter(delta < 0 ? 1 : -1);
                            }}
                            onTouchCancel={() => { letterTouchStartX.current = null; }}
                            onMouseDown={(event) => {
                              if (event.button === 0) letterTouchStartX.current = event.clientX;
                            }}
                            onMouseUp={(event) => {
                              if (letterTouchStartX.current === null) return;
                              const delta = event.clientX - letterTouchStartX.current;
                              letterTouchStartX.current = null;
                              if (Math.abs(delta) > 45) moveLetter(delta < 0 ? 1 : -1);
                            }}
                          >
                            <div className="letter-flashcard-top">
                              <span>{t("letterLabel").replace("{current}", String(activeLetterIndex + 1).padStart(2, "0"))}</span>
                              <span>{activeLetterIndex + 1} / {selectedLesson.letters.length}</span>
                            </div>
                            <strong className="letter-flashcard-character" lang="ar" dir="rtl">{letter.character}</strong>
                            <span className="letter-flashcard-name">{letter.name.split(" (")[0]}</span>
                            <p className="letter-flashcard-note">{letter.note ?? t("letterNoteFallback")}</p>

                          </div>
                          <div className="letter-flashcard-progress" aria-label={t("letterCardLabel").replace("{current}", String(activeLetterIndex + 1)).replace("{total}", String(selectedLesson.letters.length))}>
                            {selectedLesson.letters.map((item, index) => (
                              <button
                                key={item.character}
                                type="button"
                                className={index === activeLetterIndex ? "letter-progress-dot is-active" : "letter-progress-dot"}
                                data-touch-hint={t("goToLetter").replace("{number}", String(index + 1))}
                                aria-label={t("goToLetter").replace("{number}", String(index + 1))}
                                aria-current={index === activeLetterIndex ? "step" : undefined}
                                onClick={() => setActiveLetterIndex(index)}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
                {((selectedLesson.studyCards && activeStudyCardIndex === selectedLesson.studyCards.length - 1) || (!selectedLesson.studyCards && activeLetterIndex === selectedLesson.letters.length - 1)) && (
                  <button className="primary-button modal-button study-start" type="button" onClick={() => { setLessonPhase("practice"); setQuestionIndex(0); setSelectedAnswer(null); setTypedAnswer(""); }}>
                    {t("continueToPractice")}
                  </button>
                )}
              </div>
            ) : lessonFinished ? (
              <div className="lesson-result">
                {examMode ? (
                  <>
                    <div className="result-symbol">{correctAnswers >= 8 ? "✓" : "↻"}</div>
                    <span className="section-label">{t("examSectionLabel")}</span>
                    <h2 id="stage-modal-title">{correctAnswers >= 8 ? t("examPassedTitle") : t("examRetryTitle")}</h2>
                    <p>{t("examResult").replace("{correct}", String(correctAnswers))}</p>
                    <div className="result-score">{correctAnswers}/10</div>
                    <p>{correctAnswers >= 8 ? t("examPassedDescription") : t("examRetryDescription")}</p>
                    {correctAnswers >= 8 ? (
                      <button className="primary-button modal-button" onClick={() => { setSelectedLesson(null); setLessonFinished(false); setExamMode(false); setSelectedStage(stages[1]); }}>{t("openStageTwo")}</button>
                    ) : (
                      <button className="primary-button modal-button" onClick={startExam}>{t("retakeExam")}</button>
                    )}
                  </>
                ) : (
                  <>
                    <div className={"result-symbol" + (!reviewMode && !currentLessonPassed ? " result-symbol-retry" : "")}>
                      {reviewMode ? "↻" : currentLessonPassed ? "✓" : "↻"}
                    </div>
                    <span className="section-label">
                      {reviewMode ? t("reviewCompletedLabel") : currentLessonPassed ? t("lessonPassedLabel") : t("needsPracticeLabel")}
                    </span>
                    <h2 id="stage-modal-title">
                      {reviewMode ? t("reviewCompletedTitle") : currentLessonPassed ? t("lessonPassedTitle") : t("scoreNotEnoughTitle")}
                    </h2>
                    <p>{t("correctAnswersSummary").replace("{correct}", String(correctAnswers)).replace("{total}", String(selectedLesson.questions.length))}</p>
                    <div className={"result-score" + (!reviewMode && !currentLessonPassed ? " result-score-retry" : "")}>
                      {correctAnswers}/{selectedLesson.questions.length}
                    </div>
                    <p>
                      {reviewMode
                        ? t("reviewAnswersSaved")
                        : currentLessonPassed
                          ? t("nextLessonUnlocked")
                          : t("passRequirement").replace("{required}", String(currentLessonRequiredCorrect)).replace("{total}", String(selectedLesson.questions.length))}
                    </p>
                    {reviewMode ? (
                      <button className="primary-button modal-button" onClick={() => { setSelectedLesson(null); setLessonFinished(false); setReviewMode(false); setReviewMistakeIds([]); setExamMode(false); }}>{t("backToLessonList")}</button>
                    ) : currentLessonPassed ? (
                      <button className="primary-button modal-button" onClick={continueLearningJourney}>{continueJourneyLabel}</button>
                    ) : (
                      <button className="primary-button modal-button" onClick={retryLessonPractice}>{t("retryTasks")}</button>
                    )}
                  </>
                )}
              </div>
            ) : currentQuestion ? (
              <>
                <div className="lesson-topline">
                  <span className="section-label">{examMode ? t("examPracticeLabel") : reviewMode ? t("reviewPracticeLabel") : t("lessonPracticeLabel").replace("{id}", String(selectedLesson.id))}</span>
                  <span className="lesson-step">{t("questionProgress").replace("{current}", String(questionIndex + 1)).replace("{total}", String(selectedLesson.questions.length))}</span>
                </div>
                <div className="lesson-progress"><span style={{ width: `${((questionIndex + (selectedAnswer ? 1 : 0)) / selectedLesson.questions.length) * 100}%` }} /></div>
                <h2 id="stage-modal-title">{selectedLesson.title}</h2>
                <p className="lesson-intro">{selectedLesson.goal}</p>
                <div className="question-block">
                  <span className="question-label">{t("checkYourself")}</span>
                  <h3>{currentQuestion.prompt}</h3>
                  {currentQuestion.mode === "recall" ? (
                    <>
                      {currentQuestion.stimulus && (
                        <div
                          className={`recall-stimulus ${currentQuestion.stimulusLang !== "ar" ? "recall-stimulus-text" : ""} ${currentQuestion.stimulus.length > 24 ? "recall-stimulus-long" : ""}`}
                          lang={currentQuestion.stimulusLang ?? "ar"}
                          dir={currentQuestion.stimulusDir ?? "rtl"}
                        >{currentQuestion.stimulus}</div>
                      )}
                      <form className="recall-form" onSubmit={(event) => { event.preventDefault(); if (typedAnswer.trim()) answerQuestion(typedAnswer.trim()); }}>
                        <label className="recall-label" htmlFor="recall-answer">{t("answerFromMemory")}</label>
                        <input
                          id="recall-answer"
                          className="recall-input"
                          type="text"
                          value={typedAnswer}
                          onChange={(event) => setTypedAnswer(event.target.value)}
                          placeholder={t("answerPlaceholder")}
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          disabled={selectedAnswer !== null}
                        />
                        {selectedAnswer === null && (
                          <button className="primary-button modal-button" type="submit" disabled={!typedAnswer.trim()}>
                            {t("checkAnswer")}
                          </button>
                        )}
                      </form>
                    </>
                  ) : (
                    <>
                      {currentQuestion.stimulus && (
                        <div
                          className={`recall-stimulus ${currentQuestion.stimulusLang !== "ar" ? "recall-stimulus-text" : ""} ${currentQuestion.stimulus.length > 24 ? "recall-stimulus-long" : ""}`}
                          lang={currentQuestion.stimulusLang ?? "ar"}
                          dir={currentQuestion.stimulusDir ?? "rtl"}
                        >{currentQuestion.stimulus}</div>
                      )}
                      <div className="answer-options">
                        {currentQuestion.options.map((option) => {
                        const isCorrect = option === currentQuestion.correct;
                        const isSelected = option === selectedAnswer;
                        const stateClass = selectedAnswer === null ? "" : isCorrect ? "answer-correct" : isSelected ? "answer-wrong" : "answer-muted";
                        const optionStyleClass = currentQuestion.optionsStyle === "text"
                          ? "answer-option-text"
                          : currentQuestion.optionsStyle === "phrase"
                            ? "answer-option-phrase"
                            : "";
                        return (
                          <button
                            key={option}
                            className={`answer-option ${optionStyleClass} ${stateClass}`}
                            onClick={() => answerQuestion(option)}
                            disabled={selectedAnswer !== null}
                            lang={currentQuestion.optionsLang ?? "ar"}
                            dir={currentQuestion.optionsDir ?? "rtl"}
                          >
                            {option}
                          </button>
                        );
                      })}
                      </div>
                    </>
                  )}
                  {selectedAnswer !== null && (
                    <div className={`answer-feedback ${currentQuestionCorrect ? "feedback-correct" : "feedback-wrong"}`} aria-live="polite">
                      <strong>{currentQuestionCorrect ? t("correctFeedbackHeading") : t("correctAnswerHeading")}</strong>
                      <span>{currentQuestionCorrect ? currentQuestion.explanation : `${currentQuestion.correct}. ${currentQuestion.explanation}`}</span>
                    </div>
                  )}
                </div>
                <button type="button" className="lesson-report-trigger" onClick={() => { setReportOpen((open) => !open); setReportStatus("idle"); }} aria-expanded={reportOpen}>{t("reportProblem")}</button>
                {reportOpen && (
                  <form className="lesson-report-panel" onSubmit={submitLessonReport}>
                    {reportStatus === "sent" ? <p className="lesson-report-success" role="status">{t("reportSent")}</p> : (
                      <>
                        <label htmlFor="lesson-report-category">{t("reportCategoryLabel")}</label>
                        <select id="lesson-report-category" value={reportCategory} onChange={(event) => setReportCategory(event.target.value)}>
                          <option value="incorrect_translation">{t("reportIncorrectTranslation")}</option>
                          <option value="arabic_text">{t("reportArabicText")}</option>
                          <option value="pronunciation">{t("reportPronunciation")}</option>
                          <option value="incorrect_answer">{t("reportIncorrectAnswer")}</option>
                          <option value="technical_issue">{t("reportTechnicalIssue")}</option>
                          <option value="other">{t("reportOther")}</option>
                        </select>
                        <label htmlFor="lesson-report-description">{t("reportDetailsOptional")}</label>
                        <textarea id="lesson-report-description" value={reportDescription} onChange={(event) => setReportDescription(event.target.value.slice(0, 1000))} placeholder={t("reportDetailsPlaceholder")} rows={3} maxLength={1000} />
                        {reportStatus === "error" && <p className="lesson-report-error" role="alert">{t("reportSendError")}</p>}
                        <div className="lesson-report-actions">
                          <button type="button" className="lesson-report-cancel" onClick={() => setReportOpen(false)}>{t("cancel")}</button>
                          <button type="submit" className="lesson-report-submit" disabled={reportStatus === "sending"}>{reportStatus === "sending" ? t("sending") : t("sendReport")}</button>
                        </div>
                      </>
                    )}
                  </form>
                )}
              </>
            ) : null}
          </section>
        </div>
      )}
        </div>
      <MotionEnhancements />
    </main>
  );
}
