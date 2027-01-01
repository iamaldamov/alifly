import type { Language } from "./i18n/language";
import { translate, type TranslationKey } from "./i18n/translations";

export type LearningMapStage = {
  id: number;
  title: string;
  description: string;
  icon: string;
  lessons: number;
  completedLessons: number;
  unlocked: boolean;
  passed: boolean;
};

export type LearningAchievement = {
  id: string;
  icon: string;
  title: string;
  description: string;
  unlocked: boolean;
};

type LearningMapProps = {
  stages: LearningMapStage[];
  currentStageId: number;
  achievements: LearningAchievement[];
  language: Language;
  onSelectStage: (stageId: number) => void;
};

export default function LearningMap({
  stages,
  currentStageId,
  achievements,
  language,
  onSelectStage,
}: LearningMapProps) {
  const t = (key: TranslationKey) => translate(language, key);
  const completedLessons = stages.reduce((total, stage) => total + stage.completedLessons, 0);
  const totalLessons = stages.reduce((total, stage) => total + stage.lessons, 0);
  const progressPercent = totalLessons > 0
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;

  return (
    <section className="learning-map" id="learning-path" aria-labelledby="learning-map-title">
      <div className="learning-map-overview">
        <div className="learning-map-overview-copy">
          <span className="learning-map-eyebrow">{t("mapEyebrow")}</span>
          <h2 id="learning-map-title">{t("mapTitle")}</h2>
          <p>{t("mapDescription")}</p>
        </div>
        <div className="learning-map-overview-score" aria-label={t("overallJourney")}>
          <strong>{progressPercent}%</strong>
          <span>{t("overallJourney")}</span>
        </div>
        <div
          className="learning-map-overview-track"
          role="progressbar"
          aria-label={t("overallJourney")}
          aria-valuemin={0}
          aria-valuemax={totalLessons}
          aria-valuenow={completedLessons}
        >
          <span style={{ width: progressPercent + "%" }} />
        </div>
        <div className="learning-map-overview-foot">
          <span>{completedLessons} / {totalLessons} {t("totalLessons")}</span>
          <span>{stages.filter((stage) => stage.passed).length} / {stages.length} {t("totalStages")}</span>
        </div>
      </div>

      <div className="learning-map-route-heading">
        <div>
          <span className="learning-map-eyebrow">{t("mapSection")}</span>
          <h3>{t("nextStep")}</h3>
        </div>
        <span className="learning-map-route-hint">{t("orderedStages")}</span>
      </div>

      <ol className="learning-map-route">
        {stages.map((stage, index) => {
          const stagePercent = stage.lessons > 0
            ? Math.round((stage.completedLessons / stage.lessons) * 100)
            : 0;
          const isCurrent = stage.id === currentStageId && !stage.passed;
          const examPending = stage.id === 1
            && stage.completedLessons === stage.lessons
            && !stage.passed;
          const stateLabel = stage.passed
            ? t("stageCompleted")
            : !stage.unlocked
              ? t("completePrevious")
              : examPending
                ? t("lessonsDoneExam")
                : isCurrent
                  ? t("currentStage")
                  : t("stageOpen");

          return (
            <li
              key={stage.id}
              className={[
                "learning-map-stop",
                stage.passed ? "is-complete" : "",
                !stage.unlocked ? "is-locked" : "",
                isCurrent ? "is-current" : "",
                examPending ? "has-exam" : "",
              ].filter(Boolean).join(" ")}
            >
              <span className="learning-map-node" aria-hidden="true">
                {stage.passed ? "✓" : String(index + 1).padStart(2, "0")}
              </span>
              <button
                type="button"
                className="workspace-learning-stage learning-map-stage"
                data-testid={`learning-map-stage-${stage.id}`}
                disabled={!stage.unlocked}
                aria-label={`${t("stageLabel")} ${String(stage.id).padStart(2, "0")}: ${stage.title}. ${stateLabel}. ${stage.completedLessons} / ${stage.lessons} ${t("lessonCount")}.`}
                onClick={() => onSelectStage(stage.id)}
              >
                <span className="learning-map-stage-copy">
                  <span className="learning-map-stage-topline">
                    <span>{t("stageLabel")} {String(stage.id).padStart(2, "0")}</span>
                    <span>{stage.completedLessons} / {stage.lessons} {t("lessonCount")}</span>
                  </span>
                  <strong>{stage.title}</strong>
                  <span className="learning-map-stage-description">{stage.description}</span>
                  <span className="learning-map-stage-track" aria-hidden="true">
                    <span style={{ width: stagePercent + "%" }} />
                  </span>
                  <em>{stateLabel}</em>
                </span>
                <span className="learning-map-stage-symbol" aria-hidden="true">
                  {stage.passed ? "✓" : stage.unlocked ? (stage.id === 2 ? "بَ" : stage.icon) : "⌑"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="learning-map-achievements" aria-labelledby="learning-map-achievements-title">
        <div className="learning-map-route-heading">
          <div>
            <span className="learning-map-eyebrow">{t("achievementsEyebrow")}</span>
            <h3 id="learning-map-achievements-title">{t("achievements")}</h3>
          </div>
          <span className="learning-map-achievement-count">
            {achievements.filter((item) => item.unlocked).length} / {achievements.length}
          </span>
        </div>
        <div className="learning-map-achievement-grid">
          {achievements.map((achievement) => (
            <article
              key={achievement.id}
              className={`learning-map-achievement ${achievement.unlocked ? "is-unlocked" : "is-locked"}`}
              aria-label={`${achievement.title}: ${achievement.unlocked ? t("received") : t("ahead")}`}
            >
              <span className="learning-map-achievement-icon" aria-hidden="true">
                {achievement.unlocked ? achievement.icon : "· · ·"}
              </span>
              <span className="learning-map-achievement-copy">
                <strong>{achievement.title}</strong>
                <span>{achievement.description}</span>
                <em>{achievement.unlocked ? t("received") : t("ahead")}</em>
              </span>
            </article>
          ))}
        </div>
      </section>
      <p className="learning-map-footnote">{t("achievementFootnote")}</p>
    </section>
  );
}
