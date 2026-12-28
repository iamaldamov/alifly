import { useMemo, useState } from "react";
import { WORDS, type Word } from "./data/arabic-vocabulary";
import { arabicSentenceLessons } from "./data/arabic-sentence-lessons";

export type { Word };

const ROUND_SIZE = 10;
const MATCH_SIZE = 6;
const PHRASE_ROUND_SIZE = 5;
const BEST_SCORE_KEY = "alifly-word-game-best";

type ActivityMode = "quiz" | "reverse" | "flashcards" | "matching" | "builder" | "phrases";

type SentencePuzzle = {
  arabic: string;
  translation: string;
  tokens: string[];
};

// Reuse only phrases already present in the verified beginner lesson material.
const SENTENCE_PUZZLES: SentencePuzzle[] = Array.from(
  new Map(
    arabicSentenceLessons.flatMap((lesson) =>
      lesson.studyCards
        .filter((card) => card.arabic.includes(" ") && !card.arabic.includes("؟"))
        .map((card) => [card.arabic, {
          arabic: card.arabic,
          translation: card.translation,
          tokens: card.arabic.trim().split(/\s+/),
        }] as const),
    ),
  ).values(),
);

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

  const [reverseDeck, setReverseDeck] = useState<Word[]>(() => shuffle(WORDS).slice(0, ROUND_SIZE));
  const [reverseIndex, setReverseIndex] = useState(0);
  const [reverseSelected, setReverseSelected] = useState<string | null>(null);
  const [reverseScore, setReverseScore] = useState(0);
  const [reverseFinished, setReverseFinished] = useState(false);

  const [phraseDeck, setPhraseDeck] = useState<SentencePuzzle[]>(() => shuffle(SENTENCE_PUZZLES).slice(0, PHRASE_ROUND_SIZE));
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseSelected, setPhraseSelected] = useState<string | null>(null);
  const [phraseScore, setPhraseScore] = useState(0);
  const [phraseFinished, setPhraseFinished] = useState(false);

  const [matchingWords, setMatchingWords] = useState<Word[]>(() => shuffle(WORDS).slice(0, MATCH_SIZE));
  const [matchingArabicOrder, setMatchingArabicOrder] = useState<string[]>(() => shuffle(matchingWords).map((word) => word.arabic));
  const [matchingTranslationOrder, setMatchingTranslationOrder] = useState<string[]>(() => shuffle(matchingWords).map((word) => word.translation));
  const [selectedArabic, setSelectedArabic] = useState<string | null>(null);
  const [selectedTranslation, setSelectedTranslation] = useState<string | null>(null);
  const [matchedWords, setMatchedWords] = useState<string[]>([]);
  const [matchingAttempts, setMatchingAttempts] = useState(0);
  const [matchingFeedback, setMatchingFeedback] = useState("");

  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [selectedSentenceBlocks, setSelectedSentenceBlocks] = useState<number[]>([]);
  const [sentenceSolved, setSentenceSolved] = useState(false);
  const [sentenceFeedback, setSentenceFeedback] = useState("");

  const currentWord = roundWords[currentIndex];
  const options = useMemo(() => {
    if (!currentWord) return [];
    const distractors = shuffle(WORDS.filter((word) => word.translation !== currentWord.translation)).slice(0, 3);
    return shuffle([currentWord, ...distractors]);
  }, [currentWord]);

  const currentFlashcard = flashcardDeck[flashcardIndex];
  const currentReverseWord = reverseDeck[reverseIndex];
  const reverseOptions = useMemo(() => {
    if (!currentReverseWord) return [];
    const distractors = shuffle(WORDS.filter((word) => word.arabic !== currentReverseWord.arabic)).slice(0, 3);
    return shuffle([currentReverseWord, ...distractors]);
  }, [currentReverseWord]);
  const currentPhrase = phraseDeck[phraseIndex];
  const phraseOptions = useMemo(() => {
    if (!currentPhrase) return [];
    const distractors = shuffle(
      [...new Set(
        SENTENCE_PUZZLES
          .filter((phrase) => phrase.arabic !== currentPhrase.arabic)
          .map((phrase) => phrase.translation),
      )],
    ).slice(0, 3);
    return shuffle([...new Set([currentPhrase.translation, ...distractors])]);
  }, [currentPhrase]);
  const matchingComplete = matchedWords.length === matchingWords.length;
  const currentSentence = SENTENCE_PUZZLES[sentenceIndex % SENTENCE_PUZZLES.length];
  const sentenceBlocks = useMemo(() => {
    const blocks = currentSentence.tokens.map((text, id) => ({ id, text }));
    const mixed = shuffle(blocks);
    return mixed.length > 1 && mixed.every((block, index) => block.id === index)
      ? [...mixed.slice(1), mixed[0]]
      : mixed;
  }, [currentSentence, sentenceIndex]);

  const chooseAnswer = (answer: string) => {
    if (selectedAnswer !== null || !currentWord) return;
    setSelectedAnswer(answer);
    const correct = answer === currentWord.translation;
    onAnswer?.(currentWord, correct);
    if (correct) setScore((value) => value + 1);
  };

  const chooseReverseAnswer = (answer: string) => {
    if (reverseSelected !== null || !currentReverseWord) return;
    setReverseSelected(answer);
    const correct = answer === currentReverseWord.arabic;
    onAnswer?.(currentReverseWord, correct);
    if (correct) setReverseScore((value) => value + 1);
  };

  const restartReverse = () => {
    setReverseDeck(shuffle(WORDS).slice(0, ROUND_SIZE));
    setReverseIndex(0);
    setReverseSelected(null);
    setReverseScore(0);
    setReverseFinished(false);
  };

  const nextReverse = () => {
    if (reverseIndex === reverseDeck.length - 1) {
      setReverseFinished(true);
      return;
    }
    setReverseIndex((index) => index + 1);
    setReverseSelected(null);
  };

  const choosePhraseAnswer = (answer: string) => {
    if (phraseSelected !== null || !currentPhrase) return;
    setPhraseSelected(answer);
    if (answer === currentPhrase.translation) setPhraseScore((value) => value + 1);
  };

  const restartPhrases = () => {
    setPhraseDeck(shuffle(SENTENCE_PUZZLES).slice(0, PHRASE_ROUND_SIZE));
    setPhraseIndex(0);
    setPhraseSelected(null);
    setPhraseScore(0);
    setPhraseFinished(false);
  };

  const nextPhrase = () => {
    if (phraseIndex === phraseDeck.length - 1) {
      setPhraseFinished(true);
      return;
    }
    setPhraseIndex((index) => index + 1);
    setPhraseSelected(null);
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

  const resetSentence = () => {
    setSelectedSentenceBlocks([]);
    setSentenceFeedback("");
  };

  const checkSentence = () => {
    if (selectedSentenceBlocks.length !== currentSentence.tokens.length || sentenceSolved) return;
    const assembled = selectedSentenceBlocks
      .map((id) => sentenceBlocks.find((block) => block.id === id)?.text ?? "")
      .join(" ");
    const correct = assembled === currentSentence.tokens.join(" ");
    setSentenceFeedback(correct ? "Верно! Ты собрал предложение." : "Порядок слов пока неверный. Попробуй ещё раз.");
    if (correct) setSentenceSolved(true);
  };

  const nextSentence = () => {
    setSentenceIndex((index) => (index + 1) % SENTENCE_PUZZLES.length);
    setSelectedSentenceBlocks([]);
    setSentenceSolved(false);
    setSentenceFeedback("");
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
          <p>Шесть коротких форматов: узнавай слова, вспоминай перевод и понимай фразы.</p>
        </div>
        <div className="word-game-best-pill">★ Рекорд теста: {bestScore}/{ROUND_SIZE}</div>
      </div>

      <div className="word-game-mode-tabs" role="group" aria-label="Формат упражнения">
        <button type="button" className={gameMode === "quiz" ? "is-active" : ""} aria-pressed={gameMode === "quiz"} onClick={() => setGameMode("quiz")}>Мини-тест</button>
        <button type="button" className={gameMode === "reverse" ? "is-active" : ""} aria-pressed={gameMode === "reverse"} onClick={() => setGameMode("reverse")}>Обратный тест</button>
        <button type="button" className={gameMode === "flashcards" ? "is-active" : ""} aria-pressed={gameMode === "flashcards"} onClick={() => setGameMode("flashcards")}>Карточки</button>
        <button type="button" className={gameMode === "matching" ? "is-active" : ""} aria-pressed={gameMode === "matching"} onClick={() => setGameMode("matching")}>Найди пары</button>
        <button type="button" className={gameMode === "builder" ? "is-active" : ""} aria-pressed={gameMode === "builder"} onClick={() => setGameMode("builder")}>Собери фразу</button>
        <button type="button" className={gameMode === "phrases" ? "is-active" : ""} aria-pressed={gameMode === "phrases"} onClick={() => setGameMode("phrases")}>Пойми фразу</button>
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

        {gameMode === "reverse" && (
          reverseFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">ОБРАТНЫЙ ТЕСТ · РЕЗУЛЬТАТ</div>
              <div className="word-game-result-icon" aria-hidden="true">{reverseScore >= 8 ? "✦" : "↻"}</div>
              <h3>Тренировка завершена</h3>
              <p className="word-game-result-score">{reverseScore} из {reverseDeck.length} правильных ответов</p>
              <p className="word-game-muted">Теперь ты вспоминал не перевод по арабскому слову, а само арабское слово по русскому значению.</p>
              <button className="word-game-primary" type="button" onClick={restartReverse}>Повторить тренировку</button>
            </div>
          ) : currentReverseWord ? (
            <>
              <div className="word-game-topline">
                <span>ОБРАТНОЕ ВСПОМИНАНИЕ · {reverseIndex + 1} ИЗ {reverseDeck.length}</span>
                <strong>{reverseScore} верно</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label="Прогресс обратного теста" aria-valuemin={0} aria-valuemax={reverseDeck.length} aria-valuenow={reverseIndex + (reverseSelected !== null ? 1 : 0)}>
                <span style={{ width: (((reverseIndex + (reverseSelected !== null ? 1 : 0)) / reverseDeck.length) * 100) + "%" }} />
              </div>
              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">Как будет по-арабски?</div>
                <div className="word-game-reverse-meaning">«{currentReverseWord.translation}»</div>
              </div>
              <div className="word-game-options">
                {reverseOptions.map((option) => {
                  const isCorrect = option.arabic === currentReverseWord.arabic;
                  const isSelected = reverseSelected === option.arabic;
                  const stateClass = reverseSelected === null ? "" : isCorrect ? " is-correct" : isSelected ? " is-wrong" : "";
                  return (
                    <button
                      key={option.arabic}
                      type="button"
                      className={"word-game-option word-game-option-arabic" + stateClass}
                      lang="ar"
                      dir="rtl"
                      onClick={() => chooseReverseAnswer(option.arabic)}
                      disabled={reverseSelected !== null}
                      aria-pressed={isSelected}
                    >
                      {option.arabic}
                    </button>
                  );
                })}
              </div>
              {reverseSelected !== null && (
                <div className={"word-game-feedback " + (reverseSelected === currentReverseWord.arabic ? "is-correct" : "is-wrong")} role="status" aria-live="polite">
                  <strong>{reverseSelected === currentReverseWord.arabic ? "Верно! Ты вспомнил арабское слово." : "Почти! Правильный ответ:"}</strong>
                  <span lang="ar" dir="rtl">{currentReverseWord.arabic} · {currentReverseWord.transliteration} — {currentReverseWord.translation}</span>
                </div>
              )}
              <button className="word-game-primary" type="button" onClick={nextReverse} disabled={reverseSelected === null}>
                {reverseIndex === reverseDeck.length - 1 ? "Завершить тренировку" : "Следующее слово"}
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
              <button className="word-game-secondary" type="button" onClick={beginAllFlashcards}>Начать заново · все слова</button>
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

        {gameMode === "builder" && currentSentence && (
          <>
            <div className="word-game-topline">
              <span>СОБЕРИ ПРЕДЛОЖЕНИЕ</span>
              <strong>{sentenceIndex + 1} / {SENTENCE_PUZZLES.length}</strong>
            </div>
            <div className="word-game-progress" role="progressbar" aria-label="Прогресс сборки предложений" aria-valuemin={0} aria-valuemax={SENTENCE_PUZZLES.length} aria-valuenow={sentenceIndex + (sentenceSolved ? 1 : 0)}>
              <span style={{ width: (((sentenceIndex + (sentenceSolved ? 1 : 0)) / SENTENCE_PUZZLES.length) * 100) + "%" }} />
            </div>
            <div className="word-game-builder-prompt">
              <span>Собери предложение по переводу</span>
              <strong>«{currentSentence.translation}»</strong>
            </div>
            <div className="word-game-builder-answer" lang="ar" dir="rtl" aria-label="Собранное предложение">
              {selectedSentenceBlocks.length === 0 && <span className="word-game-builder-placeholder">Выбери блоки в правильном порядке</span>}
              {selectedSentenceBlocks.map((id) => {
                const block = sentenceBlocks.find((item) => item.id === id);
                return block ? (
                  <button key={id} type="button" className="word-game-builder-token" onClick={() => { if (!sentenceSolved) { setSelectedSentenceBlocks((items) => items.filter((item) => item !== id)); setSentenceFeedback(""); } }} disabled={sentenceSolved}>
                    {block.text}
                  </button>
                ) : null;
              })}
            </div>
            <div className="word-game-builder-bank" aria-label="Доступные блоки">
              {sentenceBlocks.map((block) => (
                <button
                  key={block.id}
                  type="button"
                  className="word-game-builder-token"
                  lang="ar"
                  dir="rtl"
                  onClick={() => { if (!sentenceSolved && !selectedSentenceBlocks.includes(block.id)) { setSelectedSentenceBlocks((items) => [...items, block.id]); setSentenceFeedback(""); } }}
                  disabled={sentenceSolved || selectedSentenceBlocks.includes(block.id)}
                >
                  {block.text}
                </button>
              ))}
            </div>
            <div className="word-game-match-actions">
              <button className="word-game-secondary" type="button" onClick={resetSentence} disabled={selectedSentenceBlocks.length === 0 || sentenceSolved}>Сбросить</button>
              <button className="word-game-primary" type="button" onClick={checkSentence} disabled={selectedSentenceBlocks.length !== currentSentence.tokens.length || sentenceSolved}>Проверить</button>
            </div>
            {sentenceFeedback && <p className={"word-game-match-feedback" + (sentenceSolved ? " is-correct" : " is-wrong")} role="status" aria-live="polite">{sentenceFeedback}</p>}
            {sentenceSolved && <button className="word-game-primary" type="button" onClick={nextSentence}>Следующее предложение <span aria-hidden="true">→</span></button>}
          </>
        )}

        {gameMode === "phrases" && (
          phraseFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">ПОНИМАНИЕ ФРАЗ · РЕЗУЛЬТАТ</div>
              <div className="word-game-result-icon" aria-hidden="true">{phraseScore === phraseDeck.length ? "✦" : "📖"}</div>
              <h3>Раунд завершён</h3>
              <p className="word-game-result-score">{phraseScore} из {phraseDeck.length} правильных ответов</p>
              <p className="word-game-muted">Ты учился понимать целую арабскую фразу, а не только отдельные слова.</p>
              <button className="word-game-primary" type="button" onClick={restartPhrases}>Новый раунд</button>
            </div>
          ) : currentPhrase ? (
            <>
              <div className="word-game-topline">
                <span>ПОНИМАНИЕ ФРАЗ · {phraseIndex + 1} ИЗ {phraseDeck.length}</span>
                <strong>{phraseScore} верно</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label="Прогресс понимания фраз" aria-valuemin={0} aria-valuemax={phraseDeck.length} aria-valuenow={phraseIndex + (phraseSelected !== null ? 1 : 0)}>
                <span style={{ width: (((phraseIndex + (phraseSelected !== null ? 1 : 0)) / phraseDeck.length) * 100) + "%" }} />
              </div>
              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">Что означает эта фраза?</div>
                <div className="word-game-arabic word-game-phrase-question" lang="ar" dir="rtl">{currentPhrase.arabic}</div>
              </div>
              <div className="word-game-options">
                {phraseOptions.map((option) => {
                  const isCorrect = option === currentPhrase.translation;
                  const isSelected = phraseSelected === option;
                  const stateClass = phraseSelected === null ? "" : isCorrect ? " is-correct" : isSelected ? " is-wrong" : "";
                  return (
                    <button
                      key={option}
                      type="button"
                      className={"word-game-option" + stateClass}
                      onClick={() => choosePhraseAnswer(option)}
                      disabled={phraseSelected !== null}
                      aria-pressed={isSelected}
                    >
                      <span>{option}</span>
                      {phraseSelected !== null && isCorrect && <span aria-hidden="true">✓</span>}
                      {phraseSelected !== null && isSelected && !isCorrect && <span aria-hidden="true">×</span>}
                    </button>
                  );
                })}
              </div>
              {phraseSelected !== null && (
                <div className={"word-game-feedback " + (phraseSelected === currentPhrase.translation ? "is-correct" : "is-wrong")} role="status" aria-live="polite">
                  <strong>{phraseSelected === currentPhrase.translation ? "Верно! Ты понял смысл фразы." : "Почти! Правильный перевод:"}</strong>
                  <span>{currentPhrase.translation}</span>
                </div>
              )}
              <button className="word-game-primary" type="button" onClick={nextPhrase} disabled={phraseSelected === null}>
                {phraseIndex === phraseDeck.length - 1 ? "Завершить раунд" : "Следующая фраза"}
                <span aria-hidden="true">→</span>
              </button>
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
