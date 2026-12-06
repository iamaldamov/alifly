import { useMemo, useState } from "react";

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
  { arabic: "أُمّ", transliteration: "умм", translation: "мама" },
  { arabic: "أَب", transliteration: "аб", translation: "отец" },
  { arabic: "أَخ", transliteration: "ах", translation: "брат" },
  { arabic: "أُخْت", transliteration: "ухт", translation: "сестра" },
  { arabic: "عَيْن", transliteration: "айн", translation: "глаз" },
  { arabic: "أَنْف", transliteration: "анф", translation: "нос" },
  { arabic: "فَم", transliteration: "фам", translation: "рот" },
  { arabic: "يَد", transliteration: "йад", translation: "рука" },
  { arabic: "أُذُن", transliteration: "удхун", translation: "ухо" },
  { arabic: "رَأْس", transliteration: "ра'с", translation: "голова" },
  { arabic: "وَجْه", transliteration: "ваджх", translation: "лицо" },
  { arabic: "قَلْب", transliteration: "къальб", translation: "сердце" },
];

const ROUND_SIZE = 10;
const MATCH_SIZE = 6;
const BEST_SCORE_KEY = "alifly-word-game-best";

type ActivityMode = "quiz" | "flashcards" | "matching";

function shuffle<T,>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function readBestScore(): number {
  try {
    const value = Number(localStorage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

export default function WordGame({ onAnswer }: { onAnswer?: (word: Word, correct: boolean) => void }) {
  const [gameMode, setGameMode] = useState<ActivityMode>("quiz");

  const [roundWords, setRoundWords] = useState<Word[]>(() => shuffle(WORDS).slice(0, ROUND_SIZE));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [finished, setFinished] = useState(false);

  const [flashcardDeck, setFlashcardDeck] = useState<Word[]>(() => shuffle(WORDS));
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [flashcardsFinished, setFlashcardsFinished] = useState(false);
  const [flashcardsRemembered, setFlashcardsRemembered] = useState(0);
  const [reviewWords, setReviewWords] = useState<string[]>([]);

  const [matchingWords, setMatchingWords] = useState<Word[]>(() => shuffle(WORDS).slice(0, MATCH_SIZE));
  const [matchingArabicOrder, setMatchingArabicOrder] = useState<string[]>(() => shuffle(matchingWords).map((word) => word.arabic));
  const [matchingTranslationOrder, setMatchingTranslationOrder] = useState<string[]>(() => shuffle(matchingWords).map((word) => word.translation));
  const [selectedArabic, setSelectedArabic] = useState<string | null>(null);
  const [selectedTranslation, setSelectedTranslation] = useState<string | null>(null);
  const [matchedWords, setMatchedWords] = useState<string[]>([]);
  const [matchingAttempts, setMatchingAttempts] = useState(0);
  const [matchingFeedback, setMatchingFeedback] = useState("");

  const currentWord = roundWords[currentIndex];
  const options = useMemo(() => {
    if (!currentWord) return [];
    const distractors = shuffle(WORDS.filter((word) => word.translation !== currentWord.translation)).slice(0, 3);
    return shuffle([currentWord, ...distractors]);
  }, [currentWord]);

  const currentFlashcard = flashcardDeck[flashcardIndex];
  const matchingComplete = matchedWords.length === matchingWords.length;

  const chooseAnswer = (answer: string) => {
    if (selectedAnswer !== null || !currentWord) return;
    setSelectedAnswer(answer);
    const correct = answer === currentWord.translation;
    onAnswer?.(currentWord, correct);
    if (correct) setScore((value) => value + 1);
  };

  const goNext = () => {
    if (currentIndex === roundWords.length - 1) {
      setFinished(true);
      const finalScore = score;
      if (finalScore > bestScore) {
        setBestScore(finalScore);
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(finalScore));
        } catch {
          // The game remains playable when browser storage is unavailable.
        }
      }
      return;
    }
    setCurrentIndex((value) => value + 1);
    setSelectedAnswer(null);
  };

  const restartQuiz = () => {
    setRoundWords(shuffle(WORDS).slice(0, ROUND_SIZE));
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setFinished(false);
  };

  const beginAllFlashcards = () => {
    setFlashcardDeck(shuffle(WORDS));
    setFlashcardIndex(0);
    setFlashcardRevealed(false);
    setFlashcardsFinished(false);
    setFlashcardsRemembered(0);
    setReviewWords([]);
  };

  const beginDifficultFlashcards = () => {
    const difficultWords = WORDS.filter((word) => reviewWords.includes(word.arabic));
    if (difficultWords.length === 0) return;
    setFlashcardDeck(shuffle(difficultWords));
    setFlashcardIndex(0);
    setFlashcardRevealed(false);
    setFlashcardsFinished(false);
    setFlashcardsRemembered(0);
  };

  const rateFlashcard = (remembered: boolean) => {
    if (!currentFlashcard) return;
    onAnswer?.(currentFlashcard, remembered);
    if (remembered) {
      setFlashcardsRemembered((count) => count + 1);
      setReviewWords((current) => current.filter((word) => word !== currentFlashcard.arabic));
    } else {
      setReviewWords((current) => [...new Set([...current, currentFlashcard.arabic])]);
    }

    if (flashcardIndex === flashcardDeck.length - 1) {
      setFlashcardsFinished(true);
      return;
    }
    setFlashcardIndex((index) => index + 1);
    setFlashcardRevealed(false);
  };

  const restartMatching = () => {
    const nextWords = shuffle(WORDS).slice(0, MATCH_SIZE);
    setMatchingWords(nextWords);
    setMatchingArabicOrder(shuffle(nextWords).map((word) => word.arabic));
    setMatchingTranslationOrder(shuffle(nextWords).map((word) => word.translation));
    setSelectedArabic(null);
    setSelectedTranslation(null);
    setMatchedWords([]);
    setMatchingAttempts(0);
    setMatchingFeedback("");
  };

  const checkMatchingPair = () => {
    if (!selectedArabic || !selectedTranslation) return;
    const word = matchingWords.find((item) => item.arabic === selectedArabic);
    if (!word) return;
    const correct = word.translation === selectedTranslation;
    setMatchingAttempts((attempts) => attempts + 1);
    onAnswer?.(word, correct);

    if (correct) {
      setMatchedWords((current) => [...current, word.arabic]);
      setMatchingFeedback("Верно! Пара найдена.");
      setSelectedArabic(null);
      setSelectedTranslation(null);
    } else {
      setMatchingFeedback("Пока не совпало. Попробуй другую комбинацию.");
    }
  };

  return (
    <section className="word-game-section" aria-labelledby="word-game-title">
      <div className="word-game-heading">
        <div>
          <span className="section-label">ТРЕНИРУЙ ПАМЯТЬ</span>
          <h2 id="word-game-title">Слово за словом</h2>
          <p>24 слова и три способа запомнить их — выбирай удобный.</p>
        </div>
        <div className="word-game-best-pill">★ Рекорд теста: {bestScore}/{ROUND_SIZE}</div>
      </div>

      <div className="word-game-mode-tabs" role="group" aria-label="Формат упражнения">
        <button type="button" className={gameMode === "quiz" ? "is-active" : ""} aria-pressed={gameMode === "quiz"} onClick={() => setGameMode("quiz")}>Мини-тест</button>
        <button type="button" className={gameMode === "flashcards" ? "is-active" : ""} aria-pressed={gameMode === "flashcards"} onClick={() => setGameMode("flashcards")}>Карточки</button>
        <button type="button" className={gameMode === "matching" ? "is-active" : ""} aria-pressed={gameMode === "matching"} onClick={() => setGameMode("matching")}>Найди пары</button>
      </div>

      <div className="word-game-card">
        {gameMode === "quiz" && (
          finished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">МИНИ-ТЕСТ · РЕЗУЛЬТАТ</div>
              <div className="word-game-result-icon" aria-hidden="true">{score >= 8 ? "🏆" : "🌱"}</div>
              <h3>Раунд завершён!</h3>
              <p className="word-game-result-score">{score} из {roundWords.length} правильных ответов</p>
              <p className="word-game-muted">
                {score === roundWords.length
                  ? "Прекрасно! Ты запомнил все слова."
                  : score >= 8
                    ? "Отличный результат. Повтори слова, которые вызвали трудности."
                    : "Хорошее начало. Повтори слова и попробуй ещё раз."}
              </p>
              <div className="word-game-best">Лучший результат: {Math.max(bestScore, score)} / {ROUND_SIZE}</div>
              <button className="word-game-primary" type="button" onClick={restartQuiz}>Сыграть ещё раз</button>
            </div>
          ) : currentWord ? (
            <>
              <div className="word-game-topline">
                <span>ВОПРОС {currentIndex + 1} ИЗ {roundWords.length}</span>
                <strong>{score} очков</strong>
              </div>
              <div
                className="word-game-progress"
                role="progressbar"
                aria-label="Прогресс игры"
                aria-valuemin={0}
                aria-valuemax={roundWords.length}
                aria-valuenow={currentIndex + (selectedAnswer !== null ? 1 : 0)}
              >
                <span style={{ width: (((currentIndex + (selectedAnswer !== null ? 1 : 0)) / roundWords.length) * 100) + "%" }} />
              </div>

              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">Что означает это слово?</div>
                <div className="word-game-arabic" lang="ar" dir="rtl">{currentWord.arabic}</div>
                <div className="word-game-transliteration">{currentWord.transliteration}</div>
              </div>
              <div className="word-game-options">
                {options.map((option) => {
                  const isCorrect = option.translation === currentWord.translation;
                  const isSelected = selectedAnswer === option.translation;
                  const stateClass = selectedAnswer === null
                    ? ""
                    : isCorrect
                      ? " is-correct"
                      : isSelected
                        ? " is-wrong"
                        : "";
                  return (
                    <button
                      className={"word-game-option" + stateClass}
                      type="button"
                      key={option.translation}
                      onClick={() => chooseAnswer(option.translation)}
                      disabled={selectedAnswer !== null}
                      aria-pressed={isSelected}
                    >
                      <span>{option.translation}</span>
                      {selectedAnswer !== null && isCorrect && <span aria-hidden="true">✓</span>}
                      {selectedAnswer !== null && isSelected && !isCorrect && <span aria-hidden="true">×</span>}
                    </button>
                  );
                })}
              </div>

              {selectedAnswer !== null && (
                <div className={"word-game-feedback " + (selectedAnswer === currentWord.translation ? "is-correct" : "is-wrong")} role="status" aria-live="polite">
                  <strong>{selectedAnswer === currentWord.translation ? "Верно! Отличная работа." : "Почти! Правильный ответ:"}</strong>
                  <span>{currentWord.arabic} — {currentWord.translation}</span>
                </div>
              )}

              <button className="word-game-primary" type="button" onClick={goNext} disabled={selectedAnswer === null}>
                {currentIndex === roundWords.length - 1 ? "Завершить игру" : "Следующее слово"}
                <span aria-hidden="true">→</span>
              </button>
            </>
          ) : null
        )}

        {gameMode === "flashcards" && (
          flashcardsFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">КАРТОЧКИ · РЕЗУЛЬТАТ</div>
              <div className="word-game-result-icon" aria-hidden="true">{reviewWords.length === 0 ? "✦" : "↻"}</div>
              <h3>Карточки просмотрены!</h3>
              <p className="word-game-result-score">{flashcardsRemembered} из {flashcardDeck.length} вспомнил самостоятельно</p>
              <p className="word-game-muted">{reviewWords.length === 0 ? "Отлично! Все слова отмечены как знакомые." : "Слова, которые пока трудно вспомнить, собраны отдельно."}</p>
              {reviewWords.length > 0 && (
                <button className="word-game-primary" type="button" onClick={beginDifficultFlashcards}>Повторить сложные · {reviewWords.length}</button>
              )}
              <button className="word-game-secondary" type="button" onClick={beginAllFlashcards}>Начать заново · все 24 слова</button>
            </div>
          ) : currentFlashcard ? (
            <>
              <div className="word-game-topline">
                <span>КАРТОЧКА {flashcardIndex + 1} ИЗ {flashcardDeck.length}</span>
                <strong>Помню: {flashcardsRemembered}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label="Прогресс карточек" aria-valuemin={0} aria-valuemax={flashcardDeck.length} aria-valuenow={flashcardIndex + 1}>
                <span style={{ width: (((flashcardIndex + 1) / flashcardDeck.length) * 100) + "%" }} />
              </div>
              <article className={"word-game-flashcard" + (flashcardRevealed ? " is-revealed" : "")}>
                <span className="word-game-flashcard-kicker">ВСПОМНИ ЗНАЧЕНИЕ</span>
                <strong className="word-game-arabic" lang="ar" dir="rtl">{currentFlashcard.arabic}</strong>
                {flashcardRevealed ? (
                  <>
                    <span className="word-game-transliteration">{currentFlashcard.transliteration}</span>
                    <strong className="word-game-flashcard-translation">{currentFlashcard.translation}</strong>
                  </>
                ) : (
                  <p className="word-game-muted">Прочитай слово и попробуй назвать перевод до открытия ответа.</p>
                )}
              </article>
              {!flashcardRevealed ? (
                <button className="word-game-primary" type="button" onClick={() => setFlashcardRevealed(true)}>Показать ответ</button>
              ) : (
                <div className="word-game-self-rating">
                  <button className="word-game-secondary" type="button" onClick={() => rateFlashcard(false)}>Нужно повторить</button>
                  <button className="word-game-primary" type="button" onClick={() => rateFlashcard(true)}>Запомнил</button>
                </div>
              )}
            </>
          ) : null
        )}

        {gameMode === "matching" && (
          matchingComplete ? (
            <div className="word-game-result">
              <div className="word-game-kicker">НАЙДИ ПАРЫ · РЕЗУЛЬТАТ</div>
              <div className="word-game-result-icon" aria-hidden="true">🏆</div>
              <h3>Все пары найдены!</h3>
              <p className="word-game-result-score">{matchingWords.length} из {matchingWords.length} пар</p>
              <p className="word-game-muted">Попыток: {matchingAttempts}. Повтори игру, чтобы закрепить слова ещё раз.</p>
              <button className="word-game-primary" type="button" onClick={restartMatching}>Новая подборка</button>
            </div>
          ) : (
            <>
              <div className="word-game-topline">
                <span>СОЕДИНИ АРАБСКОЕ СЛОВО И ПЕРЕВОД</span>
                <strong>{matchedWords.length} / {matchingWords.length}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label="Найденные пары" aria-valuemin={0} aria-valuemax={matchingWords.length} aria-valuenow={matchedWords.length}>
                <span style={{ width: ((matchedWords.length / matchingWords.length) * 100) + "%" }} />
              </div>
              <div className="word-game-match-columns">
                <div className="word-game-match-list" aria-label="Арабские слова">
                  {matchingArabicOrder.map((arabic) => {
                    const isMatched = matchedWords.includes(arabic);
                    const isSelected = selectedArabic === arabic;
                    return (
                      <button
                        key={arabic}
                        type="button"
                        className={"word-game-match-option word-game-match-arabic" + (isMatched ? " is-matched" : isSelected ? " is-selected" : "")}
                        data-word-key={arabic}
                        lang="ar"
                        dir="rtl"
                        aria-pressed={isSelected}
                        disabled={isMatched}
                        onClick={() => { setSelectedArabic(arabic); setMatchingFeedback(""); }}
                      >{arabic}</button>
                    );
                  })}
                </div>
                <div className="word-game-match-list" aria-label="Переводы">
                  {matchingTranslationOrder.map((translation) => {
                    const word = matchingWords.find((item) => item.translation === translation);
                    const isMatched = Boolean(word && matchedWords.includes(word.arabic));
                    const isSelected = selectedTranslation === translation;
                    return (
                      <button
                        key={translation}
                        type="button"
                        className={"word-game-match-option word-game-match-translation" + (isMatched ? " is-matched" : isSelected ? " is-selected" : "")}
                        data-word-key={word?.arabic}
                        aria-pressed={isSelected}
                        disabled={isMatched}
                        onClick={() => { setSelectedTranslation(translation); setMatchingFeedback(""); }}
                      >{translation}</button>
                    );
                  })}
                </div>
              </div>
              <div className="word-game-match-actions">
                <button className="word-game-secondary" type="button" onClick={() => { setSelectedArabic(null); setSelectedTranslation(null); setMatchingFeedback(""); }} disabled={!selectedArabic && !selectedTranslation}>Сбросить выбор</button>
                <button className="word-game-primary" type="button" onClick={checkMatchingPair} disabled={!selectedArabic || !selectedTranslation}>Проверить пару</button>
              </div>
              {matchingFeedback && <p className="word-game-match-feedback" role="status" aria-live="polite">{matchingFeedback}</p>}
            </>
          )
        )}
      </div>
    </section>
  );
}
