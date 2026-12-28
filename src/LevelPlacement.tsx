import { useState } from "react";
import { useLanguage } from "./i18n/LanguageProvider";
import { isLearningLevel, type LearningLevel } from "./learning-level";

export { isLearningLevel };
export type { LearningLevel };

type LevelOption = {
  level: LearningLevel;
  title: string;
  summary: string;
  route: string;
};

type DiagnosticQuestion = {
  prompt: string;
  stimulus?: string;
  stimulusLang?: "ar" | "ru";
  stimulusDir?: "rtl" | "ltr";
  options: string[];
  correct: string;
  levelOnMiss: LearningLevel;
  correctFeedback: string;
  wrongFeedback: string;
};

type Props = {
  currentLevel: LearningLevel | null;
  onSelectLevel: (level: LearningLevel) => void;
  onClose?: () => void;
};

const diagnosticQuestions: DiagnosticQuestion[] = [
  {
    prompt: "Выбери букву, которая называется «ба».",
    options: ["ت", "ب", "ث"],
    correct: "ب",
    levelOnMiss: 1,
    correctFeedback: "Ты узнаёшь букву. Проверим, как ты читаешь огласовки.",
    wrongFeedback: "Начнём с букв и их отличительных точек.",
  },
  {
    prompt: "Как читается сочетание بَ?",
    stimulus: "بَ",
    options: ["би", "бу", "ба"],
    correct: "ба",
    levelOnMiss: 2,
    correctFeedback: "Хорошо. Теперь проверим чтение целого слова.",
    wrongFeedback: "Тебе подойдёт блок огласовок и чтения слогов.",
  },
  {
    prompt: "Как читается слово كِتَاب?",
    stimulus: "كِتَاب",
    options: ["катаб", "китаб", "кутуб"],
    correct: "китаб",
    levelOnMiss: 2,
    correctFeedback: "Ты читаешь простое слово. Осталась короткая проверка понимания фразы.",
    wrongFeedback: "Закрепим огласовки, долгие гласные и чтение слов.",
  },
  {
    prompt: "Что означает фраза مَا اسْمُكَ؟",
    stimulus: "مَا اسْمُكَ؟",
    options: ["Откуда ты?", "Как дела?", "Как тебя зовут?"],
    correct: "Как тебя зовут?",
    levelOnMiss: 3,
    correctFeedback: "Ты уверенно справился с вводной проверкой.",
    wrongFeedback: "Начни с простых слов, а затем переходи к диалогам.",
  },
];

export default function LevelPlacement({ currentLevel, onSelectLevel, onClose }: Props) {
  const { t } = useLanguage();
  const levelOptions: LevelOption[] = [
    { level: 1, title: t("placementLevel1Title"), summary: t("placementLevel1Summary"), route: t("placementLevel1Route") },
    { level: 2, title: t("placementLevel2Title"), summary: t("placementLevel2Summary"), route: t("placementLevel2Route") },
    { level: 3, title: t("placementLevel3Title"), summary: t("placementLevel3Summary"), route: t("placementLevel3Route") },
    { level: 4, title: t("placementLevel4Title"), summary: t("placementLevel4Summary"), route: t("placementLevel4Route") },
  ];
  const [mode, setMode] = useState<"choose" | "diagnostic" | "result">("choose");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; recommendation: LearningLevel | null; message: string } | null>(null);
  const [recommendedLevel, setRecommendedLevel] = useState<LearningLevel | null>(null);

  const currentQuestion = diagnosticQuestions[questionIndex];
  const recommendedOption = levelOptions.find((item) => item.level === recommendedLevel);

  const answerQuestion = (answer: string) => {
    if (!currentQuestion || feedback) return;
    const correct = answer === currentQuestion.correct;
    const recommendation = correct
      ? questionIndex === diagnosticQuestions.length - 1 ? 4 : null
      : currentQuestion.levelOnMiss;

    setFeedback({
      correct,
      recommendation,
      message: correct ? currentQuestion.correctFeedback : currentQuestion.wrongFeedback,
    });

    if (recommendation !== null) setRecommendedLevel(recommendation);
  };

  const continueDiagnostic = () => {
    if (!feedback) return;
    if (feedback.recommendation !== null) {
      setMode("result");
      return;
    }
    setQuestionIndex((index) => index + 1);
    setFeedback(null);
  };

  const restartDiagnostic = () => {
    setQuestionIndex(0);
    setFeedback(null);
    setRecommendedLevel(null);
    setMode("diagnostic");
  };

  return (
    <section className="level-placement" aria-labelledby="level-placement-title">
      <div className="level-placement-header">
        <div>
          <span className="section-label">{t("placementEyebrow")}</span>
          <h2 id="level-placement-title">
            {mode === "result" ? t("placementResultTitle") : mode === "diagnostic" ? t("placementDiagnosticTitle") : t("placementChooseTitle")}
          </h2>
          <p>
            {mode === "choose"
              ? t("placementChooseIntro")
              : mode === "diagnostic"
                ? t("placementDiagnosticIntro")
                : t("placementResultIntro")}
          </p>
        </div>
        {onClose && (
          <button className="level-placement-close" type="button" onClick={onClose} aria-label={t("placementClose")}>
            ×
          </button>
        )}
      </div>

      {mode === "choose" && (
        <>
          <div className="level-options">
            {levelOptions.map((option) => (
              <button
                className={"level-option" + (currentLevel === option.level ? " is-current" : "")}
                key={option.level}
                type="button"
                onClick={() => onSelectLevel(option.level)}
                aria-pressed={currentLevel === option.level}
              >
                <span className="level-option-number">0{option.level}</span>
                <strong>{option.title}</strong>
                <span className="level-option-summary">{option.summary}</span>
                <span className="level-option-route">{option.route} →</span>
                {currentLevel === option.level && <span className="level-current-label">{t("placementCurrentLabel")}</span>}
              </button>
            ))}
          </div>
          <div className="level-placement-footer">
            <p>{t("placementPreviousTopicsNote")}</p>
            <button className="level-diagnostic-button" type="button" onClick={restartDiagnostic}>
              {t("placementDiagnosticButton")}
            </button>
          </div>
          <p className="level-placement-note">
            {t("placementLevel4Note")}
          </p>
        </>
      )}

      {mode === "diagnostic" && currentQuestion && (
        <div className="level-diagnostic" lang="ru">
          <div className="level-diagnostic-topline">
            <span>{t("placementQuestionLabel").replace("{current}", String(questionIndex + 1)).replace("{total}", String(diagnosticQuestions.length))}</span>
            <span>{Math.round(((questionIndex + 1) / diagnosticQuestions.length) * 100)}%</span>
          </div>
          <div className="level-diagnostic-progress" aria-hidden="true">
            <span style={{ width: ((questionIndex + 1) / diagnosticQuestions.length) * 100 + "%" }} />
          </div>
          <p className="level-placement-note" role="note">{t("placementDiagnosticLanguageNote")}</p>
          <h3>{currentQuestion.prompt}</h3>
          {currentQuestion.stimulus && (
            <div className="level-diagnostic-stimulus" lang={currentQuestion.stimulusLang ?? "ar"} dir={currentQuestion.stimulusDir ?? "rtl"}>
              {currentQuestion.stimulus}
            </div>
          )}
          <div className="level-diagnostic-options">
            {currentQuestion.options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => answerQuestion(option)}
                disabled={feedback !== null}
                className={
                  feedback === null
                    ? "level-diagnostic-option"
                    : option === currentQuestion.correct
                      ? "level-diagnostic-option is-correct"
                      : "level-diagnostic-option"
                }
                lang={/[\u0600-\u06FF]/.test(option) ? "ar" : undefined}
                dir={/[\u0600-\u06FF]/.test(option) ? "rtl" : undefined}
              >
                {option}
              </button>
            ))}
          </div>
          {feedback && (
            <div className={"level-diagnostic-feedback" + (feedback.correct ? " is-correct" : " is-wrong")} role="status" aria-live="polite">
              <strong>{feedback.correct ? t("placementCorrect") : t("placementTryAgain")}</strong>
              <span>{feedback.message}</span>
              <button type="button" onClick={continueDiagnostic}>{t("placementContinue")}</button>
            </div>
          )}
        </div>
      )}

      {mode === "result" && recommendedOption && recommendedLevel !== null && (
        <div className="level-diagnostic-result">
          <span className="level-result-number">0{recommendedLevel}</span>
          <div>
            <strong>{recommendedOption.title}</strong>
            <p>{recommendedOption.summary}</p>
            <small>{recommendedOption.route}</small>
          </div>
          <button className="primary-button" type="button" onClick={() => onSelectLevel(recommendedLevel)}>
            {t("placementStartLearning")}
          </button>
          <button className="level-diagnostic-retry" type="button" onClick={restartDiagnostic}>
            {t("placementRestart")}
          </button>
        </div>
      )}
    </section>
  );
}
