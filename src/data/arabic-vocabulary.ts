export type Word = {
  arabic: string;
  transliteration: string;
  translation: string;
};

export const WORDS: Word[] = [
  { arabic: "كِتَاب", transliteration: "китааб", translation: "книга" },
  { arabic: "بَيْت", transliteration: "байт", translation: "дом" },
  { arabic: "بَاب", transliteration: "бааб", translation: "дверь" },
  { arabic: "مَاء", transliteration: "маа", translation: "вода" },
  { arabic: "قَلَم", transliteration: "къалам", translation: "ручка" },
  { arabic: "شَمْس", transliteration: "шамс", translation: "солнце" },
  { arabic: "قَمَر", transliteration: "къамар", translation: "луна" },
  { arabic: "مَدْرَسَة", transliteration: "мадраса", translation: "школа" },
  { arabic: "وَلَد", transliteration: "валад", translation: "мальчик" },
  { arabic: "بِنْت", transliteration: "бинт", translation: "девочка" },
  { arabic: "كُرْسِيّ", transliteration: "курсий", translation: "стул" },
  { arabic: "خُبْز", transliteration: "хубз", translation: "хлеб" },
];
