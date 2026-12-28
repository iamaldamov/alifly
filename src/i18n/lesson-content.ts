import { WORDS as SOURCE_WORDS } from "../data/arabic-vocabulary";
import type { Language } from "./language";

type LessonLetter = { character: string; name: string; note?: string };
type LessonCard = {
  arabic: string;
  transliteration: string;
  translation: string;
  note?: string;
  recallCue?: string;
  acceptedTransliterations?: string[];
  acceptedTranslations?: string[];
};
type LessonQuestion = {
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
export type LocalizableLesson = {
  id: number;
  title: string;
  goal: string;
  letters: LessonLetter[];
  studyCards?: LessonCard[];
  questions: LessonQuestion[];
};

type LetterInfo = { name: string; note?: string };

export const ENGLISH_LETTERS: Record<string, LetterInfo> = {
  "ا": { name: "alif", note: "A straight vertical stroke." },
  "ب": { name: "bāʾ (b)", note: "One dot below the letter." },
  "ت": { name: "tāʾ (t)", note: "Two dots above the letter." },
  "ث": { name: "thāʾ (th)", note: "Three dots above. Place the tip of your tongue lightly between your teeth and pronounce the sound without voicing it, as in the beginning of “think”." },
  "ج": { name: "jīm (j)", note: "One dot below the letter." },
  "ح": { name: "ḥāʾ (deep h)", note: "No dots. A voiceless pharyngeal sound; English h is not an exact match." },
  "خ": { name: "khāʾ (kh)", note: "One dot above. A voiceless fricative produced toward the back of the mouth." },
  "د": { name: "dāl (d)", note: "No dots." },
  "ذ": { name: "dhāl (dh)", note: "One dot above. The tongue comes lightly between the teeth; the sound is voiced, as in “this”." },
  "ر": { name: "rāʾ (r)", note: "A short, tapped or trilled r sound." },
  "ز": { name: "zāy (z)", note: "One dot above the letter." },
  "س": { name: "sīn (s)", note: "Three upward strokes and no dots." },
  "ش": { name: "shīn (sh)", note: "Three dots above the letter." },
  "ص": { name: "ṣād (emphatic s)", note: "An emphatic s-like consonant. The back of the tongue is raised, giving the sound a heavier quality." },
  "ض": { name: "ḍād (emphatic d)", note: "An emphatic consonant, not the same as د. The tongue is retracted, giving the sound a heavier quality." },
  "ط": { name: "ṭāʾ (emphatic t)", note: "An emphatic t-like consonant, not the same as ت. The tongue is retracted, giving the sound a heavier quality." },
  "ظ": { name: "ẓāʾ (emphatic dh)", note: "One dot above. In Modern Standard Arabic this is a voiced emphatic interdental consonant; English z is only an approximation." },
  "ع": { name: "ʿayn", note: "A deep pharyngeal sound with no exact equivalent in English." },
  "غ": { name: "ghayn (gh)", note: "A voiced fricative produced at the back of the mouth." },
  "ف": { name: "fāʾ (f)", note: "One dot above the letter." },
  "ق": { name: "qāf (q)", note: "A deep stop produced at the back of the mouth; it is not the same as ك." },
  "ك": { name: "kāf (k)", note: "A k sound produced farther forward than ق." },
  "ل": { name: "lām (l)", note: "An l sound." },
  "م": { name: "mīm (m)", note: "An m sound." },
  "ن": { name: "nūn (n)", note: "An n sound; it has one dot above." },
  "ه": { name: "hāʾ (light h)", note: "A light breathy h sound. Do not confuse it with ح or خ." },
  "و": { name: "wāw (w)", note: "A w sound; it can also help represent a long /ū/ vowel." },
  "ي": { name: "yāʾ (y)", note: "A y sound; it can also help represent a long /ī/ vowel." },
};

const ALPHABET_LESSONS: Record<number, { title: string; goal: string }> = {
  20: { title: "Alif, bāʾ, tāʾ and thāʾ", goal: "Learn to recognize and recall alif, bāʾ, tāʾ and thāʾ." },
  21: { title: "Jīm, ḥāʾ and khāʾ", goal: "Distinguish three letters with a similar base shape by paying attention to their dots." },
  22: { title: "Dāl and dhāl", goal: "Learn this pair of letters, which differ by one dot above." },
  23: { title: "Rāʾ, zāy, sīn and shīn", goal: "Learn to distinguish four new letters." },
  24: { title: "Ṣād, ḍād and emphatic ṭāʾ", goal: "Learn three emphatic consonants and their distinctive articulation." },
  25: { title: "Ẓāʾ, ʿayn and ghayn", goal: "Distinguish three letters with distinctive places of articulation." },
  26: { title: "Fāʾ, qāf and kāf", goal: "Compare these three letters and remember their characteristic shapes." },
  27: { title: "Lām, mīm and nūn", goal: "Review three new letters and their distinctive shapes." },
  28: { title: "Hāʾ, wāw and yāʾ", goal: "Finish the alphabet by learning the final three letters." },
};

const SHORT_VOWEL_LESSONS: Record<number, { title: string; goal: string; letters: Record<string, LetterInfo>; questions: LessonQuestion[] }> = {
  6: {
    title: "Fatḥa: the short /a/ sound",
    goal: "Recognize the fatḥa mark and read simple combinations that use it.",
    letters: {
      "بَ": { name: "ba", note: "The fatḥa above the letter represents a short /a/ sound." },
      "تَ": { name: "ta", note: "Tāʾ with a fatḥa is pronounced ta." },
      "مَ": { name: "ma", note: "Mīm with a fatḥa is pronounced ma." },
    },
    questions: [
      { prompt: "What is the name of the mark above a letter that represents a short /a/ sound?", options: [], correct: "Fatḥa", explanation: "Fatḥa is a short diagonal stroke above a letter. For example, بَ is pronounced ba.", mode: "recall", acceptedAnswers: ["fatha", "fatḥa"] },
      { prompt: "How is بَ pronounced?", options: [], correct: "ba", explanation: "The letter bāʾ with a fatḥa is pronounced ba.", mode: "recall" },
      { prompt: "Where is the fatḥa placed?", options: [], correct: "Above the letter", explanation: "The fatḥa is written above the consonant.", mode: "recall" },
    ],
  },
  7: {
    title: "Kasra: the short /i/ sound",
    goal: "Recognize the kasra below a letter and read combinations that use it.",
    letters: {
      "بِ": { name: "bi", note: "The kasra below the letter represents a short /i/ sound." },
      "تِ": { name: "ti", note: "Tāʾ with a kasra is pronounced ti." },
      "مِ": { name: "mi", note: "Mīm with a kasra is pronounced mi." },
    },
    questions: [
      { prompt: "What is the name of the short stroke written below a letter?", options: [], correct: "Kasra", explanation: "Kasra is a short stroke below a letter. It represents the short /i/ sound.", mode: "recall", acceptedAnswers: ["kasra", "kasrah"] },
      { prompt: "How is بِ pronounced?", options: [], correct: "bi", explanation: "The letter bāʾ with a kasra is pronounced bi.", mode: "recall" },
      { prompt: "Where is the kasra placed?", options: [], correct: "Below the letter", explanation: "The kasra is written below the consonant.", mode: "recall" },
    ],
  },
  8: {
    title: "Ḍamma: the short /u/ sound",
    goal: "Learn the ḍamma and compare the three short-vowel marks.",
    letters: {
      "بُ": { name: "bu", note: "The ḍamma above the letter represents a short /u/ sound." },
      "تُ": { name: "tu", note: "Tāʾ with a ḍamma is pronounced tu." },
      "مُ": { name: "mu", note: "Mīm with a ḍamma is pronounced mu." },
    },
    questions: [
      { prompt: "What is the name of the mark that looks like a small curl above a letter?", options: [], correct: "Ḍamma", explanation: "The ḍamma is written above a letter and represents a short /u/ sound.", mode: "recall", acceptedAnswers: ["damma", "ḍamma", "dammah"] },
      { prompt: "How is بُ pronounced?", options: [], correct: "bu", explanation: "The letter bāʾ with a ḍamma is pronounced bu.", mode: "recall" },
      { prompt: "Which mapping is correct?", options: [], correct: "Ḍamma — /u/", explanation: "Remember: fatḥa represents short /a/, kasra represents short /i/, and ḍamma represents short /u/.", mode: "recall" },
    ],
  },
};

const READING_LESSONS: Record<number, {
  title: string;
  goal: string;
  letters: Record<string, LetterInfo>;
  questions: LessonQuestion[];
}> = {
  9: {
    title: "Joining letters: your first word",
    goal: "Read كَتَبَ from right to left and notice how familiar letters connect within a word.",
    letters: {
      "كَتَبَ": { name: "kataba — he wrote", note: "Read from right to left: كَ → تَ → بَ. Without vowel marks, the connected spelling is كتب." },
      "كـ": { name: "kāf in initial position", note: "The initial form of ك connects to the following letter." },
      "ـتـ": { name: "tāʾ in medial position", note: "The medial form of ت joins to the letters on both sides." },
      "ـب": { name: "bāʾ in final position", note: "The final form of ب completes the connected spelling." },
    },
    questions: [
      { prompt: "In which direction do we read كَتَبَ?", options: ["Right to left", "Left to right", "Top to bottom"], correct: "Right to left", explanation: "Arabic is read from right to left. The letter order here is ك، ت، ب.", stimulus: "كَتَبَ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
      { prompt: "Which word means “he wrote”?", options: ["كَتَبَ", "كِتَاب", "قَلَم"], correct: "كَتَبَ", explanation: "كَتَبَ means “he wrote”. كِتَاب means “book”, and قَلَم means “pen”.", stimulus: "كَتَبَ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "ar" },
      { prompt: "Which form of ت appears in the middle of كَتَبَ?", options: ["ت", "تـ", "ـتـ"], correct: "ـتـ", explanation: "In the middle of a connected word, ت takes the form ـتـ.", stimulus: "كَتَبَ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "ar" },
    ],
  },
  10: {
    title: "Sukūn: a consonant without a short vowel",
    goal: "Recognize the sukūn and avoid adding an extra short vowel after the marked consonant.",
    letters: {
      "فْ": { name: "fāʾ with sukūn", note: "The ْ mark shows that no short vowel follows this consonant." },
      "لْ": { name: "lām with sukūn", note: "After لْ, move to the next sound or finish the syllable. Do not insert an extra a, i or u sound." },
      "عِلْم": { name: "ʿilm — knowledge", note: "In this learning example, sukūn is placed over ل: عِ + لْ + م. Roman letters are only an approximation of Arabic pronunciation." },
    },
    questions: [
      { prompt: "What does the sukūn mark ْ indicate?", options: ["A short /a/ sound", "The absence of a following short vowel", "A long /ī/ sound"], correct: "The absence of a following short vowel", explanation: "Sukūn marks a consonant that is not followed by a short vowel. Do not insert an extra vowel between consonants.", stimulus: "فْ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
      { prompt: "Which letter carries the sukūn in عِلْم?", options: ["ع", "ل", "م"], correct: "ل", explanation: "In عِلْم, the sukūn is placed over ل. No separate short vowel follows it.", stimulus: "عِلْم", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "ar" },
      { prompt: "Should you add a short vowel after لْ?", options: ["Yes, always /a/", "Yes, always /i/", "No"], correct: "No", explanation: "Sukūn does not represent a short vowel. It indicates that no separate short vowel follows the consonant.", stimulus: "لْ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
    ],
  },
  11: {
    title: "Long vowels",
    goal: "Distinguish a short-vowel mark from a long vowel written with its corresponding letter.",
    letters: {
      "بَا": { name: "bā — long /ā/", note: "Fatḥa followed by alif forms the long /ā/ sound." },
      "بِي": { name: "bī — long /ī/", note: "Kasra followed by yāʾ forms the long /ī/ sound." },
      "بُو": { name: "bū — long /ū/", note: "Ḍamma followed by wāw forms the long /ū/ sound." },
    },
    questions: [
      { prompt: "How is بَا pronounced?", options: ["ba — short", "bā — long", "bi — short"], correct: "bā — long", explanation: "A fatḥa followed by alif forms the long /ā/ vowel.", stimulus: "بَا", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
      { prompt: "Which letter follows kasra to form the long /ī/ sound?", options: ["ا", "ي", "و"], correct: "ي", explanation: "The long /ī/ sound follows the pattern kasra + ي.", optionsLang: "ar" },
      { prompt: "Which combination forms the long /ū/ sound?", options: ["Fatḥa + ا", "Kasra + ي", "Ḍamma + و"], correct: "Ḍamma + و", explanation: "The long /ū/ sound follows the pattern ḍamma + و.", optionsLang: "en" },
    ],
  },
  12: {
    title: "Tanwīn: the endings -un, -in and -an",
    goal: "Recognize the three tanwīn endings in a simple noun and distinguish them from shadda.",
    letters: {
      "قَلَمٌ": { name: "qalamun — a pen", note: "In this learning form, ḍammatān gives the ending -un." },
      "قَلَمٍ": { name: "qalamin — a pen", note: "In this learning form, kasratān gives the ending -in." },
      "قَلَمًا": { name: "qalaman — a pen", note: "Fatḥatān gives the ending -an; alif is part of the written form here." },
    },
    questions: [
      { prompt: "How is قَلَمٌ pronounced?", options: ["qalamin", "qalaman", "qalamun"], correct: "qalamun", explanation: "Ḍammatān is pronounced as the ending -un in this form.", stimulus: "قَلَمٌ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
      { prompt: "Which form has the ending -in?", options: ["قَلَمٌ", "قَلَمٍ", "قَلَمًا"], correct: "قَلَمٍ", explanation: "Kasratān marks the -in ending. The choice of ending in a sentence depends on the grammatical role of the noun.", optionsLang: "ar" },
      { prompt: "What does tanwīn add to the ending when pronounced?", options: ["An /n/ sound after the vowel", "A doubled consonant", "A long vowel"], correct: "An /n/ sound after the vowel", explanation: "Tanwīn is a doubled vowel mark with a final /n/ sound; it does not double the consonant.", optionsLang: "en" },
    ],
  },
  13: {
    title: "Shadda: a doubled consonant",
    goal: "Distinguish consonant doubling from a long vowel and recognize shadda in a word.",
    letters: {
      "مُعَلِّمٌ": { name: "muʿallimun — a teacher", note: "The shadda over ل marks a doubled consonant: the first part has no vowel, and the second has kasra. The -un ending is marked by tanwīn on م." },
      "لّ": { name: "lām with shadda", note: "The ـّ mark is placed above a consonant and shows that it is doubled. It does not lengthen the neighbouring vowel." },
    },
    questions: [
      { prompt: "What does the shadda mark ـّ indicate?", options: ["A doubled consonant", "A long vowel", "The absence of a vowel"], correct: "A doubled consonant", explanation: "Shadda means that the consonant is pronounced as a double consonant, even though the base letter is written once.", stimulus: "مُعَلِّمٌ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "en" },
      { prompt: "Which sound is doubled by shadda?", options: ["The consonant sound", "The vowel sound", "The whole word"], correct: "The consonant sound", explanation: "Shadda applies to the consonant. Do not confuse it with a long vowel.", optionsLang: "en" },
      { prompt: "Which letter carries the shadda in مُعَلِّمٌ?", options: ["م", "ع", "ل"], correct: "ل", explanation: "The shadda is placed over ل. In this word, lām is doubled, and kasra gives the vowel after its second part.", stimulus: "مُعَلِّمٌ", stimulusLang: "ar", stimulusDir: "rtl", optionsLang: "ar" },
    ],
  },
};

const ENGLISH_WORDS: Record<string, { transliteration: string; translation: string; note?: string }> = {
  "كِتَاب": { transliteration: "kitāb", translation: "book", note: "The alif after tāʾ represents a long /ā/ sound." },
  "بَيْت": { transliteration: "bayt", translation: "house" },
  "بَاب": { transliteration: "bāb", translation: "door" },
  "مَاء": { transliteration: "māʾ", translation: "water" },
  "قَلَم": { transliteration: "qalam", translation: "pen", note: "The letter ق is articulated farther back in the mouth than ك." },
  "شَمْس": { transliteration: "shams", translation: "sun" },
  "قَمَر": { transliteration: "qamar", translation: "moon" },
  "مَدْرَسَة": { transliteration: "madrasa", translation: "school" },
  "وَلَد": { transliteration: "walad", translation: "boy" },
  "بِنْت": { transliteration: "bint", translation: "girl" },
  "كُرْسِيّ": { transliteration: "kursiyy", translation: "chair" },
  "خُبْز": { transliteration: "khubz", translation: "bread" },
};

export function getEnglishVocabularyWord(arabic: string) {
  return ENGLISH_WORDS[arabic];
}

const ENGLISH_SENTENCE_CARDS: Record<string, { transliteration: string; translation: string; note?: string }> = {
  "مَا هَٰذَا؟": { transliteration: "mā hādhā?", translation: "What is this?", note: "مَا means “what?”, and هَٰذَا means “this” when referring to a masculine noun." },
  "هَٰذَا كِتَابٌ.": { transliteration: "hādhā kitābun", translation: "This is a book.", note: "In the present tense, Arabic normally uses no separate word for “is”. The ending -un is tanwīn." },
  "هَٰذَا بَابٌ.": { transliteration: "hādhā bābun", translation: "This is a door.", note: "The same sentence pattern is used with another familiar noun." },
  "هَٰذَا بَيْتٌ.": { transliteration: "hādhā baytun", translation: "This is a house." },
  "أَهَٰذَا بَيْتٌ؟": { transliteration: "a-hādhā baytun?", translation: "Is this a house?", note: "The opening أَ turns the statement into a yes/no question." },
  "نَعَمْ، هَٰذَا بَيْتٌ.": { transliteration: "naʿam, hādhā baytun", translation: "Yes, this is a house." },
  "أَهَٰذَا مِفْتَاحٌ؟": { transliteration: "a-hādhā miftāḥun?", translation: "Is this a key?" },
  "لا، هَٰذَا قَلَمٌ.": { transliteration: "lā, hādhā qalamun", translation: "No, this is a pen.", note: "قَلَمٌ means “pen”; مِفْتَاحٌ means “key”." },
};

const ENGLISH_SENTENCE_QUESTIONS: Record<number, { prompt: string; options: string[]; correct: string; explanation: string; optionsLang?: "ar" | "en" }[]> = {
  38: [
    { prompt: "What does مَا هَٰذَا؟ mean?", options: ["What is this?", "Who is this?", "Where is the house?"], correct: "What is this?", explanation: "مَا means “what?”, and هَٰذَا means “this”." },
    { prompt: "Choose the sentence that means “This is a book.”", options: ["هَٰذَا كِتَابٌ.", "هَٰذَا بَابٌ.", "هَٰذَا بَيْتٌ."], correct: "هَٰذَا كِتَابٌ.", explanation: "كِتَابٌ means “book”. In the present tense, the linking verb “is” is not normally written as a separate word." },
    { prompt: "Which word in هَٰذَا بَابٌ. means “door”?", options: ["هَٰذَا", "بَابٌ", "مَا"], correct: "بَابٌ", explanation: "بَابٌ means “door”. هَٰذَا means “this”, and مَا means “what?”." },
    { prompt: "Choose the sentence that means “This is a house.”", options: ["هَٰذَا بَيْتٌ.", "هَٰذَا كِتَابٌ.", "مَا هَٰذَا؟"], correct: "هَٰذَا بَيْتٌ.", explanation: "بَيْتٌ means “house”. Remember to read the Arabic line from right to left." },
  ],
  39: [
    { prompt: "What does أَهَٰذَا بَيْتٌ؟ mean?", options: ["Is this a house?", "What is this?", "This is a book."], correct: "Is this a house?", explanation: "The particle أَ at the beginning turns the statement into a yes/no question." },
    { prompt: "How do you say “yes” in Arabic?", options: ["لا", "نَعَمْ", "مَا"], correct: "نَعَمْ", explanation: "نَعَمْ means “yes”.", optionsLang: "ar" },
    { prompt: "How do you say “no” in Arabic?", options: ["هَٰذَا", "نَعَمْ", "لا"], correct: "لا", explanation: "لا means “no”.", optionsLang: "ar" },
    { prompt: "Choose the answer “No, this is a pen” to the question “Is this a key?”", options: ["نَعَمْ، هَٰذَا بَيْتٌ.", "لا، هَٰذَا قَلَمٌ.", "هَٰذَا كِتَابٌ."], correct: "لا، هَٰذَا قَلَمٌ.", explanation: "لا means “no”, and هَٰذَا قَلَمٌ means “this is a pen”.", optionsLang: "ar" },
    { prompt: "Choose the answer “Yes, this is a house.”", options: ["لا، هَٰذَا قَلَمٌ.", "نَعَمْ، هَٰذَا بَيْتٌ.", "مَا هَٰذَا؟"], correct: "نَعَمْ، هَٰذَا بَيْتٌ.", explanation: "نَعَمْ means “yes”, and هَٰذَا بَيْتٌ means “this is a house”.", optionsLang: "ar" },
  ],
};

const ENGLISH_INTRO_CARDS: Record<string, {
  transliteration: string;
  translation: string;
  note?: string;
  recallCue?: string;
}> = {
  "السَّلَامُ عَلَيْكُمْ": { transliteration: "as-salāmu ʿalaykum", translation: "Peace be upon you" },
  "وَعَلَيْكُمُ السَّلَامُ": { transliteration: "wa-ʿalaykumu s-salām", translation: "And peace be upon you" },
  "مَرْحَبًا": { transliteration: "marḥaban", translation: "Hello" },
  "أَهْلًا وَسَهْلًا": { transliteration: "ahlan wa-sahlan", translation: "Welcome" },
  "مَا اسْمُكَ؟": { transliteration: "mā ismuka?", translation: "What is your name?", note: "Use this form when speaking to a man.", recallCue: "What is your name? (addressing a man)" },
  "مَا اسْمُكِ؟": { transliteration: "mā ismuki?", translation: "What is your name?", note: "Use this form when speaking to a woman.", recallCue: "What is your name? (addressing a woman)" },
  "اسْمِي ...": { transliteration: "ismī ...", translation: "My name is …" },
  "تَشَرَّفْنَا": { transliteration: "tasharrafnā", translation: "Pleased to meet you", note: "A polite expression used when meeting someone." },
  "مِنْ أَيْنَ أَنْتَ؟": { transliteration: "min ayna anta?", translation: "Where are you from?", note: "Use this form when speaking to a man.", recallCue: "Where are you from? (addressing a man)" },
  "مِنْ أَيْنَ أَنْتِ؟": { transliteration: "min ayna anti?", translation: "Where are you from?", note: "Use this form when speaking to a woman.", recallCue: "Where are you from? (addressing a woman)" },
  "أَنَا مِنْ ...": { transliteration: "anā min ...", translation: "I am from …" },
  "أَنَا مِنْ رُوسِيَا": { transliteration: "anā min Rūsiyā", translation: "I am from Russia" },
  "كَيْفَ حَالُكَ؟": { transliteration: "kayfa ḥāluka?", translation: "How are you?", note: "Use this form when speaking to a man.", recallCue: "How are you? (addressing a man)" },
  "كَيْفَ حَالُكِ؟": { transliteration: "kayfa ḥāluki?", translation: "How are you?", note: "Use this form when speaking to a woman.", recallCue: "How are you? (addressing a woman)" },
  "أَنَا بِخَيْرٍ، شُكْرًا": { transliteration: "anā bikhayr, shukran", translation: "I am well, thank you." },
  "وَأَنْتَ؟": { transliteration: "wa-anta?", translation: "And you?", note: "When speaking to a woman, use وَأَنْتِ؟ (wa-anti?).", recallCue: "And you? (addressing a man)" },
  "الْحَمْدُ لِلَّهِ": { transliteration: "al-ḥamdu lillāh", translation: "All praise is due to Allah." },
  "السَّلَامُ عَلَيْكُمْ\nوَعَلَيْكُمُ السَّلَامُ": { transliteration: "as-salāmu ʿalaykum\nwa-ʿalaykumu s-salām", translation: "— Peace be upon you. — And peace be upon you." },
  "مَا اسْمُكِ؟\nاسْمِي سَارَةُ": { transliteration: "mā ismuki?\nismī Sārah", translation: "— What is your name? — My name is Sarah.", note: "The question is addressed to a woman.", recallCue: "Dialogue: ask a woman her name, then introduce yourself as Sarah." },
  "مِنْ أَيْنَ أَنْتِ؟\nأَنَا مِنْ رُوسِيَا": { transliteration: "min ayna anti?\nanā min Rūsiyā", translation: "— Where are you from? — I am from Russia.", note: "The question is addressed to a woman.", recallCue: "Dialogue: ask a woman where she is from, then say that you are from Russia." },
  "كَيْفَ حَالُكِ؟\nأَنَا بِخَيْرٍ، شُكْرًا": { transliteration: "kayfa ḥāluki?\nanā bikhayr, shukran", translation: "— How are you? — I am well, thank you.", note: "The question is addressed to a woman.", recallCue: "Dialogue: ask a woman how she is, then say that you are well." },
};

const INTRO_LESSON_COPY: Record<number, { title: string; goal: string }> = {
  30: { title: "Greetings and replies", goal: "Learn to start a conversation and reply to a greeting. First understand each pair, then try to recall it without a hint." },
  31: { title: "What is your name?", goal: "Ask someone their name, introduce yourself and notice the different forms used when speaking to a man or a woman." },
  32: { title: "Where are you from?", goal: "Ask where someone is from, answer about yourself and distinguish the forms used when speaking to a man or a woman." },
  33: { title: "How are you?", goal: "Ask how someone is, reply politely and return the question." },
  34: { title: "Meeting someone: a complete dialogue", goal: "Put together an introduction, from the greeting to asking how someone is. This is a final practice of familiar expressions in context." },
};

export function getEnglishPhraseTranslation(arabic: string, fallback: string): string {
  return ENGLISH_SENTENCE_CARDS[arabic]?.translation
    ?? ENGLISH_INTRO_CARDS[arabic]?.translation
    ?? ENGLISH_WORDS[arabic]?.translation
    ?? fallback;
}

export function getEnglishWord(arabic: string) {
  return ENGLISH_WORDS[arabic];
}

function localizeVocabularyQuestions(lesson: LocalizableLesson): LessonQuestion[] {
  const cards = lesson.studyCards ?? [];
  const cardByArabic = new Map(cards.map((card) => [card.arabic, card]));
  const transliterationMap = new Map(SOURCE_WORDS.map((word) => [
    word.transliteration,
    ENGLISH_WORDS[word.arabic]?.transliteration ?? word.transliteration,
  ]));
  const translationMap = new Map(SOURCE_WORDS.map((word) => [
    word.translation,
    ENGLISH_WORDS[word.arabic]?.translation ?? word.translation,
  ]));
  return lesson.questions.map((question) => {
    const card = question.stimulus ? cardByArabic.get(question.stimulus) : undefined;
    if (question.prompt === "Как читается это слово?") {
      const englishTransliteration = card ? ENGLISH_WORDS[card.arabic]?.transliteration : undefined;
      return {
        ...question,
        prompt: "How is this word pronounced?",
        options: question.options.map((option) => transliterationMap.get(option) ?? option),
        correct: transliterationMap.get(question.correct) ?? question.correct,
        explanation: card && englishTransliteration
          ? card.arabic + " is pronounced " + englishTransliteration + "."
          : question.explanation,
        optionsLang: "en",
        optionsDir: "ltr",
      };
    }
    return {
      ...question,
      prompt: "What does this word mean?",
      options: question.options.map((option) => translationMap.get(option) ?? option),
      correct: translationMap.get(question.correct) ?? question.correct,
      explanation: card
        ? card.arabic + " means “" + (ENGLISH_WORDS[card.arabic]?.translation ?? card.translation) + "”."
        : question.explanation,
      optionsLang: "en",
      optionsDir: "ltr",
    };
  });
}

function localizeIntroductionQuestions(lesson: LocalizableLesson): LessonQuestion[] {
  const cards = lesson.studyCards ?? [];
  const oldCardByArabic = new Map(cards.map((card) => [card.arabic, card]));
  const newByArabic = new Map(cards.map((card) => [
    card.arabic,
    ENGLISH_INTRO_CARDS[card.arabic],
  ]));
  const translations = new Map(cards.map((card) => [
    card.translation,
    ENGLISH_INTRO_CARDS[card.arabic]?.translation ?? card.translation,
  ]));
  return lesson.questions.map((question) => {
    if (question.prompt === "Что означает эта фраза?") {
      const card = question.stimulus ? oldCardByArabic.get(question.stimulus) : undefined;
      const english = card ? newByArabic.get(card.arabic) : undefined;
      return {
        ...question,
        prompt: "What does this phrase mean?",
        options: question.options.map((option) => translations.get(option) ?? option),
        correct: translations.get(question.correct) ?? question.correct,
        explanation: english
          ? card!.arabic + " means “" + english.translation + "”. Pronunciation: " + english.transliteration + "."
          : question.explanation,
        optionsLang: "en",
        stimulusLang: "ar",
      };
    }
    const card = cards.find((item) => item.arabic === question.correct);
    const english = card ? newByArabic.get(card.arabic) : undefined;
    return {
      ...question,
      prompt: "Choose the Arabic phrase that matches this meaning.",
      stimulus: english?.recallCue ?? english?.translation ?? question.stimulus,
      stimulusLang: "en",
      explanation: english
        ? card!.arabic + " — " + english.transliteration + ". Meaning: “" + english.translation + "”."
        : question.explanation,
      optionsLang: "ar",
    };
  });
}

export function localizeLessonContent<T extends LocalizableLesson>(lesson: T, language: Language): T {
  if (language !== "en") return lesson;

  const alphabetCopy = ALPHABET_LESSONS[lesson.id];
  if (alphabetCopy) {
    return {
      ...lesson,
      ...alphabetCopy,
      letters: lesson.letters.map((letter) => ({
        ...letter,
        ...(ENGLISH_LETTERS[letter.character] ?? {}),
      })),
    } as T;
  }

  const vowelCopy = SHORT_VOWEL_LESSONS[lesson.id];
  if (vowelCopy) {
    return {
      ...lesson,
      title: vowelCopy.title,
      goal: vowelCopy.goal,
      letters: lesson.letters.map((letter) => ({
        ...letter,
        ...(vowelCopy.letters[letter.character] ?? {}),
      })),
      questions: vowelCopy.questions,
    } as T;
  }

  const readingCopy = READING_LESSONS[lesson.id];
  if (readingCopy) {
    return {
      ...lesson,
      title: readingCopy.title,
      goal: readingCopy.goal,
      letters: lesson.letters.map((letter) => ({
        ...letter,
        ...(readingCopy.letters[letter.character] ?? {}),
      })),
      questions: readingCopy.questions,
    } as T;
  }

  const introCopy = INTRO_LESSON_COPY[lesson.id];
  if (introCopy) {
    const studyCards = lesson.studyCards?.map((card) => ({
      ...card,
      ...(ENGLISH_INTRO_CARDS[card.arabic] ?? {}),
    }));
    const base = { ...lesson, ...introCopy, studyCards };
    return {
      ...base,
      questions: localizeIntroductionQuestions(lesson),
    } as T;
  }

  if (lesson.id >= 35 && lesson.id <= 37) {
    const studyCards = lesson.studyCards?.map((card) => ({
      ...card,
      ...(ENGLISH_WORDS[card.arabic] ?? {}),
    }));
    const base = { ...lesson, studyCards };
    return {
      ...base,
      title: lesson.id === 35 ? "Book, pen, water and bread" : lesson.id === 36 ? "House, door, school and chair" : "Review: 12 words",
      goal: lesson.id === 35
        ? "Learn four everyday words. First read the Arabic spelling, then reveal the hint."
        : lesson.id === 36
          ? "Learn four more familiar objects and places. Try to recall the meaning before revealing the card."
          : "Review all twelve words with flashcards, then reinforce them with short multiple-choice exercises.",
      questions: localizeVocabularyQuestions(lesson),
    } as T;
  }

  if (lesson.id === 38 || lesson.id === 39) {
    const studyCards = lesson.studyCards?.map((card) => ({
      ...card,
      ...(ENGLISH_SENTENCE_CARDS[card.arabic] ?? {}),
    }));
    const questionCopies = ENGLISH_SENTENCE_QUESTIONS[lesson.id] ?? [];
    const questions = lesson.questions.map((question, index) => {
      const copy = questionCopies[index];
      return copy ? {
        ...question,
        ...copy,
        stimulusLang: question.stimulus ? "ar" as const : question.stimulusLang,
        optionsLang: copy.optionsLang ?? (copy.options.some((option) => /[\u0600-\u06FF]/.test(option)) ? "ar" as const : "en" as const),
        optionsDir: copy.optionsLang === "ar" || copy.options.some((option) => /[\u0600-\u06FF]/.test(option)) ? "rtl" as const : "ltr" as const,
      } : question;
    });
    return {
      ...lesson,
      title: lesson.id === 38 ? "What is this? — asking and answering" : "Yes/no questions and short answers",
      goal: lesson.id === 38
        ? "Read a short question and answer with a complete sentence using words you already know."
        : "Recognize a question introduced by أَ and learn to choose a short answer with نَعَمْ or لا.",
      studyCards,
      questions,
    } as T;
  }

  return lesson;
}
