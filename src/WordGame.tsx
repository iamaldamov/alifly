import { useEffect, useMemo, useState } from "react";
import { WORDS, type Word } from "./data/arabic-vocabulary";
import { arabicSentenceLessons } from "./data/arabic-sentence-lessons";
import { useLanguage } from "./i18n/LanguageProvider";
import { getEnglishPhraseTranslation, getEnglishWord } from "./i18n/lesson-content";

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
  const { language, t } = useLanguage();
  const localizedWords = useMemo(() => WORDS.map((word) => {
    const english = language === "en" ? getEnglishWord(word.arabic) : undefined;
    return english ? { ...word, ...english } : word;
  }), [language]);
  const localizedSentencePuzzles = useMemo(() => SENTENCE_PUZZLES.map((phrase) => ({
    ...phrase,
    translation: language === "en" ? getEnglishPhraseTranslation(phrase.arabic, phrase.translation) : phrase.translation,
  })), [language]);
  const [gameMode, setGameMode] = useState<ActivityMode>("quiz");

  const [roundWords, setRoundWords] = useState<Word[]>(() => shuffle(localizedWords).slice(0, ROUND_SIZE));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [finished, setFinished] = useState(false);

  const [flashcardDeck, setFlashcardDeck] = useState<Word[]>(() => shuffle(localizedWords));
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [flashcardsFinished, setFlashcardsFinished] = useState(false);
  const [flashcardsRemembered, setFlashcardsRemembered] = useState(0);
  const [reviewWords, setReviewWords] = useState<string[]>([]);

  const [reverseDeck, setReverseDeck] = useState<Word[]>(() => shuffle(localizedWords).slice(0, ROUND_SIZE));
  const [reverseIndex, setReverseIndex] = useState(0);
  const [reverseSelected, setReverseSelected] = useState<string | null>(null);
  const [reverseScore, setReverseScore] = useState(0);
  const [reverseFinished, setReverseFinished] = useState(false);

  const [phraseDeck, setPhraseDeck] = useState<SentencePuzzle[]>(() => shuffle(localizedSentencePuzzles).slice(0, PHRASE_ROUND_SIZE));
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseSelected, setPhraseSelected] = useState<string | null>(null);
  const [phraseScore, setPhraseScore] = useState(0);
  const [phraseFinished, setPhraseFinished] = useState(false);

  const [matchingWords, setMatchingWords] = useState<Word[]>(() => shuffle(localizedWords).slice(0, MATCH_SIZE));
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

  useEffect(() => {
    setRoundWords(shuffle(localizedWords).slice(0, ROUND_SIZE));
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setFinished(false);
    setFlashcardDeck(shuffle(localizedWords));
    setFlashcardIndex(0);
    setFlashcardRevealed(false);
    setFlashcardsFinished(false);
    setFlashcardsRemembered(0);
    setReviewWords([]);
    setReverseDeck(shuffle(localizedWords).slice(0, ROUND_SIZE));
    setReverseIndex(0);
    setReverseSelected(null);
    setReverseScore(0);
    setReverseFinished(false);
    setPhraseDeck(shuffle(localizedSentencePuzzles).slice(0, PHRASE_ROUND_SIZE));
    setPhraseIndex(0);
    setPhraseSelected(null);
    setPhraseScore(0);
    setPhraseFinished(false);
    const nextMatchingWords = shuffle(localizedWords).slice(0, MATCH_SIZE);
    setMatchingWords(nextMatchingWords);
    setMatchingArabicOrder(shuffle(nextMatchingWords).map((word) => word.arabic));
    setMatchingTranslationOrder(shuffle(nextMatchingWords).map((word) => word.translation));
    setSelectedArabic(null);
    setSelectedTranslation(null);
    setMatchedWords([]);
    setMatchingAttempts(0);
    setMatchingFeedback("");
    setSentenceIndex(0);
    setSelectedSentenceBlocks([]);
    setSentenceSolved(false);
    setSentenceFeedback("");
  }, [language, localizedWords, localizedSentencePuzzles]);

  const currentWord = roundWords[currentIndex];
  const options = useMemo(() => {
    if (!currentWord) return [];
    const distractors = shuffle(localizedWords.filter((word) => word.translation !== currentWord.translation)).slice(0, 3);
    return shuffle([currentWord, ...distractors]);
  }, [currentWord, localizedWords]);

  const currentFlashcard = flashcardDeck[flashcardIndex];
  const currentReverseWord = reverseDeck[reverseIndex];
  const reverseOptions = useMemo(() => {
    if (!currentReverseWord) return [];
    const distractors = shuffle(localizedWords.filter((word) => word.arabic !== currentReverseWord.arabic)).slice(0, 3);
    return shuffle([currentReverseWord, ...distractors]);
  }, [currentReverseWord, localizedWords]);
  const currentPhrase = phraseDeck[phraseIndex];
  const phraseOptions = useMemo(() => {
    if (!currentPhrase) return [];
    const distractors = shuffle(
      [...new Set(
        localizedSentencePuzzles
          .filter((phrase) => phrase.arabic !== currentPhrase.arabic)
          .map((phrase) => phrase.translation),
      )],
    ).slice(0, 3);
    return shuffle([...new Set([currentPhrase.translation, ...distractors])]);
  }, [currentPhrase, localizedSentencePuzzles]);
  const matchingComplete = matchedWords.length === matchingWords.length;
  const currentSentence = localizedSentencePuzzles[sentenceIndex % localizedSentencePuzzles.length];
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
    setReverseDeck(shuffle(localizedWords).slice(0, ROUND_SIZE));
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
    setPhraseDeck(shuffle(localizedSentencePuzzles).slice(0, PHRASE_ROUND_SIZE));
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
    setRoundWords(shuffle(localizedWords).slice(0, ROUND_SIZE));
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setFinished(false);
  };

  const beginAllFlashcards = () => {
    setFlashcardDeck(shuffle(localizedWords));
    setFlashcardIndex(0);
    setFlashcardRevealed(false);
    setFlashcardsFinished(false);
    setFlashcardsRemembered(0);
    setReviewWords([]);
  };

  const beginDifficultFlashcards = () => {
    const difficultWords = localizedWords.filter((word) => reviewWords.includes(word.arabic));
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
    const nextWords = shuffle(localizedWords).slice(0, MATCH_SIZE);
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
    setSentenceFeedback(correct ? t("wordGameSentenceCorrect") : t("wordGameSentenceIncorrect"));
    if (correct) setSentenceSolved(true);
  };

  const nextSentence = () => {
    setSentenceIndex((index) => (index + 1) % localizedSentencePuzzles.length);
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
      setMatchingFeedback(t("wordGamePairCorrect"));
      setSelectedArabic(null);
      setSelectedTranslation(null);
    } else {
      setMatchingFeedback(t("wordGamePairIncorrect"));
    }
  };

  return (
    <section className="word-game-section" aria-labelledby="word-game-title">
      <div className="word-game-heading">
        <div>
          <span className="section-label">{t("wordGameEyebrow")}</span>
          <h2 id="word-game-title">{t("wordGameTitle")}</h2>
          <p>{t("wordGameDescription")}</p>
        </div>
        <div className="word-game-best-pill">{t("wordGameBestScore").replace("{score}", String(bestScore) + "/" + String(ROUND_SIZE))}</div>
      </div>

      <div className="word-game-mode-tabs" role="group" aria-label={t("wordGameModeLabel")}>
        <button type="button" className={gameMode === "quiz" ? "is-active" : ""} aria-pressed={gameMode === "quiz"} onClick={() => setGameMode("quiz")}>{t("wordGameMiniQuiz")}</button>
        <button type="button" className={gameMode === "reverse" ? "is-active" : ""} aria-pressed={gameMode === "reverse"} onClick={() => setGameMode("reverse")}>{t("wordGameReverseQuiz")}</button>
        <button type="button" className={gameMode === "flashcards" ? "is-active" : ""} aria-pressed={gameMode === "flashcards"} onClick={() => setGameMode("flashcards")}>{t("flashcards")}</button>
        <button type="button" className={gameMode === "matching" ? "is-active" : ""} aria-pressed={gameMode === "matching"} onClick={() => setGameMode("matching")}>{t("wordGameFindPairs")}</button>
        <button type="button" className={gameMode === "builder" ? "is-active" : ""} aria-pressed={gameMode === "builder"} onClick={() => setGameMode("builder")}>{t("wordGameBuildPhrase")}</button>
        <button type="button" className={gameMode === "phrases" ? "is-active" : ""} aria-pressed={gameMode === "phrases"} onClick={() => setGameMode("phrases")}>{t("wordGameUnderstandPhrase")}</button>
      </div>

      <div className="word-game-card">
        {gameMode === "quiz" && (
          finished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">{t("wordGameMiniQuizResult")}</div>
              <div className="word-game-result-icon" aria-hidden="true">{score >= 8 ? "🏆" : "🌱"}</div>
              <h3>{t("wordGameRoundComplete")}</h3>
              <p className="word-game-result-score">{t("wordGameCorrectScore").replace("{score}", String(score)).replace("{total}", String(roundWords.length))}</p>
              <p className="word-game-muted">
                {score === roundWords.length
                  ? t("wordGamePerfect")
                  : score >= 8
                    ? t("wordGameStrongResult")
                    : t("wordGameGoodStart")}
              </p>
              <div className="word-game-best">{t("wordGameBestResult").replace("{score}", String(Math.max(bestScore, score)) + " / " + String(ROUND_SIZE))}</div>
              <button className="word-game-primary" type="button" onClick={restartQuiz}>{t("wordGamePlayAgain")}</button>
            </div>
          ) : currentWord ? (
            <>
              <div className="word-game-topline">
                <span>{t("wordGameQuestionProgress").replace("{current}", String(currentIndex + 1)).replace("{total}", String(roundWords.length))}</span>
                <strong>{t("wordGamePoints").replace("{score}", String(score))}</strong>
              </div>
              <div
                className="word-game-progress"
                role="progressbar"
                aria-label={t("wordGameProgressLabel")}
                aria-valuemin={0}
                aria-valuemax={roundWords.length}
                aria-valuenow={currentIndex + (selectedAnswer !== null ? 1 : 0)}
              >
                <span style={{ width: (((currentIndex + (selectedAnswer !== null ? 1 : 0)) / roundWords.length) * 100) + "%" }} />
              </div>

              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">{t("wordGameMeaningPrompt")}</div>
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
                  <strong>{selectedAnswer === currentWord.translation ? t("wordGameCorrectFeedback") : t("wordGameIncorrectFeedback")}</strong>
                  <span>{currentWord.arabic} — {currentWord.translation}</span>
                </div>
              )}

              <button className="word-game-primary" type="button" onClick={goNext} disabled={selectedAnswer === null}>
                {currentIndex === roundWords.length - 1 ? t("wordGameFinish") : t("wordGameNextWord")}
                <span aria-hidden="true">→</span>
              </button>
            </>
          ) : null
        )}

        {gameMode === "reverse" && (
          reverseFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">{t("wordGameReverseResult")}</div>
              <div className="word-game-result-icon" aria-hidden="true">{reverseScore >= 8 ? "✦" : "↻"}</div>
              <h3>{t("wordGameTrainingFinished")}</h3>
              <p className="word-game-result-score">{t("wordGameCorrectScore").replace("{score}", String(reverseScore)).replace("{total}", String(reverseDeck.length))}</p>
              <p className="word-game-muted">{t("wordGameReverseExplanation")}</p>
              <button className="word-game-primary" type="button" onClick={restartReverse}>{t("wordGameRepeatTraining")}</button>
            </div>
          ) : currentReverseWord ? (
            <>
              <div className="word-game-topline">
                <span>{t("wordGameReverseProgress").replace("{current}", String(reverseIndex + 1)).replace("{total}", String(reverseDeck.length))}</span>
                <strong>{t("wordGameCorrectCount").replace("{score}", String(reverseScore))}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label={t("wordGameReverseProgressLabel")} aria-valuemin={0} aria-valuemax={reverseDeck.length} aria-valuenow={reverseIndex + (reverseSelected !== null ? 1 : 0)}>
                <span style={{ width: (((reverseIndex + (reverseSelected !== null ? 1 : 0)) / reverseDeck.length) * 100) + "%" }} />
              </div>
              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">{t("wordGameArabicPrompt")}</div>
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
                  <strong>{reverseSelected === currentReverseWord.arabic ? t("wordGameReverseCorrect") : t("wordGameIncorrectFeedback")}</strong>
                  <span lang="ar" dir="rtl">{currentReverseWord.arabic} · {currentReverseWord.transliteration} — {currentReverseWord.translation}</span>
                </div>
              )}
              <button className="word-game-primary" type="button" onClick={nextReverse} disabled={reverseSelected === null}>
                {reverseIndex === reverseDeck.length - 1 ? t("wordGameFinishTraining") : t("wordGameNextWord")}
                <span aria-hidden="true">→</span>
              </button>
            </>
          ) : null
        )}

        {gameMode === "flashcards" && (
          flashcardsFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">{t("wordGameCardsResult")}</div>
              <div className="word-game-result-icon" aria-hidden="true">{reviewWords.length === 0 ? "✦" : "↻"}</div>
              <h3>{t("wordGameCardsViewed")}</h3>
              <p className="word-game-result-score">{t("wordGameRememberedScore").replace("{remembered}", String(flashcardsRemembered)).replace("{total}", String(flashcardDeck.length))}</p>
              <p className="word-game-muted">{reviewWords.length === 0 ? t("wordGameAllKnown") : t("wordGameHardWords")}</p>
              {reviewWords.length > 0 && (
                <button className="word-game-primary" type="button" onClick={beginDifficultFlashcards}>{t("wordGameReviewHard").replace("{count}", String(reviewWords.length))}</button>
              )}
              <button className="word-game-secondary" type="button" onClick={beginAllFlashcards}>{t("wordGameStartAll")}</button>
            </div>
          ) : currentFlashcard ? (
            <>
              <div className="word-game-topline">
                <span>{t("wordGameCardProgress").replace("{current}", String(flashcardIndex + 1)).replace("{total}", String(flashcardDeck.length))}</span>
                <strong>{t("wordGameRemember").replace("{count}", String(flashcardsRemembered))}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label={t("studyCardProgressLabel")} aria-valuemin={0} aria-valuemax={flashcardDeck.length} aria-valuenow={flashcardIndex + 1}>
                <span style={{ width: (((flashcardIndex + 1) / flashcardDeck.length) * 100) + "%" }} />
              </div>
              <article className={"word-game-flashcard" + (flashcardRevealed ? " is-revealed" : "")}>
                <span className="word-game-flashcard-kicker">{t("wordGameRememberMeaning")}</span>
                <strong className="word-game-arabic" lang="ar" dir="rtl">{currentFlashcard.arabic}</strong>
                {flashcardRevealed ? (
                  <>
                    <span className="word-game-transliteration">{currentFlashcard.transliteration}</span>
                    <strong className="word-game-flashcard-translation">{currentFlashcard.translation}</strong>
                  </>
                ) : (
                  <p className="word-game-muted">{t("wordGameReadAndRecall")}</p>
                )}
              </article>
              {!flashcardRevealed ? (
                <button className="word-game-primary" type="button" onClick={() => setFlashcardRevealed(true)}>{t("showAnswer")}</button>
              ) : (
                <div className="word-game-self-rating">
                  <button className="word-game-secondary" type="button" onClick={() => rateFlashcard(false)}>{t("wordGameNeedReview")}</button>
                  <button className="word-game-primary" type="button" onClick={() => rateFlashcard(true)}>{t("wordGameRemembered")}</button>
                </div>
              )}
            </>
          ) : null
        )}

        {gameMode === "builder" && currentSentence && (
          <>
            <div className="word-game-topline">
              <span>{t("wordGameBuildSentence")}</span>
              <strong>{sentenceIndex + 1} / {localizedSentencePuzzles.length}</strong>
            </div>
            <div className="word-game-progress" role="progressbar" aria-label={t("wordGameSentenceProgress")} aria-valuemin={0} aria-valuemax={localizedSentencePuzzles.length} aria-valuenow={sentenceIndex + (sentenceSolved ? 1 : 0)}>
              <span style={{ width: (((sentenceIndex + (sentenceSolved ? 1 : 0)) / localizedSentencePuzzles.length) * 100) + "%" }} />
            </div>
            <div className="word-game-builder-prompt">
              <span>{t("wordGameSentenceHint")}</span>
              <strong>«{currentSentence.translation}»</strong>
            </div>
            <div className="word-game-builder-answer" lang="ar" dir="rtl" aria-label={t("wordGameAssembledSentence")}>
              {selectedSentenceBlocks.length === 0 && <span className="word-game-builder-placeholder">{t("wordGameChooseBlocks")}</span>}
              {selectedSentenceBlocks.map((id) => {
                const block = sentenceBlocks.find((item) => item.id === id);
                return block ? (
                  <button key={id} type="button" className="word-game-builder-token" onClick={() => { if (!sentenceSolved) { setSelectedSentenceBlocks((items) => items.filter((item) => item !== id)); setSentenceFeedback(""); } }} disabled={sentenceSolved}>
                    {block.text}
                  </button>
                ) : null;
              })}
            </div>
            <div className="word-game-builder-bank" aria-label={t("wordGameAvailableBlocks")}>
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
              <button className="word-game-secondary" type="button" onClick={resetSentence} disabled={selectedSentenceBlocks.length === 0 || sentenceSolved}>{t("wordGameReset")}</button>
              <button className="word-game-primary" type="button" onClick={checkSentence} disabled={selectedSentenceBlocks.length !== currentSentence.tokens.length || sentenceSolved}>{t("wordGameCheck")}</button>
            </div>
            {sentenceFeedback && <p className={"word-game-match-feedback" + (sentenceSolved ? " is-correct" : " is-wrong")} role="status" aria-live="polite">{sentenceFeedback}</p>}
            {sentenceSolved && <button className="word-game-primary" type="button" onClick={nextSentence}>{t("wordGameNextSentence")} <span aria-hidden="true">→</span></button>}
          </>
        )}

        {gameMode === "phrases" && (
          phraseFinished ? (
            <div className="word-game-result">
              <div className="word-game-kicker">{t("wordGamePhraseResult")}</div>
              <div className="word-game-result-icon" aria-hidden="true">{phraseScore === phraseDeck.length ? "✦" : "📖"}</div>
              <h3>{t("wordGamePhraseRoundComplete")}</h3>
              <p className="word-game-result-score">{t("wordGameCorrectScore").replace("{score}", String(phraseScore)).replace("{total}", String(phraseDeck.length))}</p>
              <p className="word-game-muted">{t("wordGamePhraseExplanation")}</p>
              <button className="word-game-primary" type="button" onClick={restartPhrases}>{t("wordGameNewRound")}</button>
            </div>
          ) : currentPhrase ? (
            <>
              <div className="word-game-topline">
                <span>{t("wordGamePhraseProgress").replace("{current}", String(phraseIndex + 1)).replace("{total}", String(phraseDeck.length))}</span>
                <strong>{t("wordGameCorrectCount").replace("{score}", String(phraseScore))}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label={t("wordGamePhraseProgressLabel")} aria-valuemin={0} aria-valuemax={phraseDeck.length} aria-valuenow={phraseIndex + (phraseSelected !== null ? 1 : 0)}>
                <span style={{ width: (((phraseIndex + (phraseSelected !== null ? 1 : 0)) / phraseDeck.length) * 100) + "%" }} />
              </div>
              <div className="word-game-question" aria-live="polite" aria-atomic="true">
                <div className="word-game-prompt">{t("wordGamePhrasePrompt")}</div>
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
                  <strong>{phraseSelected === currentPhrase.translation ? t("wordGamePhraseCorrect") : t("wordGamePhraseIncorrect")}</strong>
                  <span>{currentPhrase.translation}</span>
                </div>
              )}
              <button className="word-game-primary" type="button" onClick={nextPhrase} disabled={phraseSelected === null}>
                {phraseIndex === phraseDeck.length - 1 ? t("wordGameFinishRound") : t("wordGameNextPhrase")}
                <span aria-hidden="true">→</span>
              </button>
            </>
          ) : null
        )}

        {gameMode === "matching" && (
          matchingComplete ? (
            <div className="word-game-result">
              <div className="word-game-kicker">{t("wordGameMatchingResult")}</div>
              <div className="word-game-result-icon" aria-hidden="true">🏆</div>
              <h3>{t("wordGameAllPairsFound")}</h3>
              <p className="word-game-result-score">{t("wordGamePairsScore").replace("{count}", String(matchingWords.length)).replace("{total}", String(matchingWords.length))}</p>
              <p className="word-game-muted">{t("wordGameAttempts").replace("{count}", String(matchingAttempts))}</p>
              <button className="word-game-primary" type="button" onClick={restartMatching}>{t("wordGameNewSet")}</button>
            </div>
          ) : (
            <>
              <div className="word-game-topline">
                <span>{t("wordGameMatchInstruction")}</span>
                <strong>{matchedWords.length} / {matchingWords.length}</strong>
              </div>
              <div className="word-game-progress" role="progressbar" aria-label={t("wordGameMatchedProgress")} aria-valuemin={0} aria-valuemax={matchingWords.length} aria-valuenow={matchedWords.length}>
                <span style={{ width: ((matchedWords.length / matchingWords.length) * 100) + "%" }} />
              </div>
              <div className="word-game-match-columns">
                <div className="word-game-match-list" aria-label={t("wordGameArabicWords")}>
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
                <div className="word-game-match-list" aria-label={t("wordGameTranslations")}>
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
                <button className="word-game-secondary" type="button" onClick={() => { setSelectedArabic(null); setSelectedTranslation(null); setMatchingFeedback(""); }} disabled={!selectedArabic && !selectedTranslation}>{t("wordGameClearSelection")}</button>
                <button className="word-game-primary" type="button" onClick={checkMatchingPair} disabled={!selectedArabic || !selectedTranslation}>{t("wordGameCheckPair")}</button>
              </div>
              {matchingFeedback && <p className="word-game-match-feedback" role="status" aria-live="polite">{matchingFeedback}</p>}
            </>
          )
        )}
      </div>
    </section>
  );
}
