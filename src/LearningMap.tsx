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
  onSelectStage: (stageId: number) => void;
};

export default function LearningMap({
  stages,
  currentStageId,
  achievements,
  onSelectStage,
}: LearningMapProps) {
  const completedLessons = stages.reduce((total, stage) => total + stage.completedLessons, 0);
  const totalLessons = stages.reduce((total, stage) => total + stage.lessons, 0);
  const progressPercent = totalLessons > 0
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;

  return (
    <section className="learning-map" id="learning-path" aria-labelledby="learning-map-title">
      <div className="learning-map-overview">
        <div className="learning-map-overview-copy">
          <span className="learning-map-eyebrow">ТВОЙ УЧЕБНЫЙ МАРШРУТ</span>
          <h2 id="learning-map-title">Путь к арабскому</h2>
          <p>Шаг за шагом: от первых букв до чтения и простых диалогов.</p>
        </div>
        <div className="learning-map-overview-score" aria-label={`Пройдено ${completedLessons} из ${totalLessons} уроков`}>
          <strong>{progressPercent}%</strong>
          <span>всего пути</span>
        </div>
        <div
          className="learning-map-overview-track"
          role="progressbar"
          aria-label="Общий прогресс обучения"
          aria-valuemin={0}
          aria-valuemax={totalLessons}
          aria-valuenow={completedLessons}
        >
          <span style={{ width: progressPercent + "%" }} />
        </div>
        <div className="learning-map-overview-foot">
          <span>{completedLessons} из {totalLessons} уроков пройдено</span>
          <span>{stages.filter((stage) => stage.passed).length} из {stages.length} этапов завершено</span>
        </div>
      </div>

      <div className="learning-map-route-heading">
        <div>
          <span className="learning-map-eyebrow">КАРТА ОБУЧЕНИЯ</span>
          <h3>Твой следующий шаг</h3>
        </div>
        <span className="learning-map-route-hint">Открывай этапы по порядку</span>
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
            ? "Этап завершён"
            : !stage.unlocked
              ? "Сначала заверши предыдущий этап"
              : examPending
                ? "Уроки пройдены · пора сдавать экзамен"
                : isCurrent
                  ? "Твой текущий этап"
                  : "Этап открыт";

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
                aria-label={`Этап ${stage.id}: ${stage.title}. ${stateLabel}. ${stage.completedLessons} из ${stage.lessons} уроков.`}
                onClick={() => onSelectStage(stage.id)}
              >
                <span className="learning-map-stage-copy">
                  <span className="learning-map-stage-topline">
                    <span>ЭТАП {String(stage.id).padStart(2, "0")}</span>
                    <span>{stage.completedLessons} / {stage.lessons} уроков</span>
                  </span>
                  <strong>{stage.title}</strong>
                  <span className="learning-map-stage-description">{stage.description}</span>
                  <span
                    className="learning-map-stage-track"
                    role="progressbar"
                    aria-label={`Прогресс этапа ${stage.id}`}
                    aria-valuemin={0}
                    aria-valuemax={stage.lessons}
                    aria-valuenow={stage.completedLessons}
                  >
                    <span style={{ width: stagePercent + "%" }} />
                  </span>
                  <em>{stateLabel}</em>
                </span>
                <span className="learning-map-stage-symbol" aria-hidden="true">
                  {stage.passed ? "✓" : stage.unlocked ? stage.icon : "⌑"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="learning-map-achievements" aria-labelledby="learning-map-achievements-title">
        <div className="learning-map-route-heading">
          <div>
            <span className="learning-map-eyebrow">ЗНАНИЯ, КОТОРЫЕ ОСТАЮТСЯ</span>
            <h3 id="learning-map-achievements-title">Достижения</h3>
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
              aria-label={`${achievement.title}: ${achievement.unlocked ? "получено" : "ещё не получено"}`}
            >
              <span className="learning-map-achievement-icon" aria-hidden="true">
                {achievement.unlocked ? achievement.icon : "· · ·"}
              </span>
              <span className="learning-map-achievement-copy">
                <strong>{achievement.title}</strong>
                <span>{achievement.description}</span>
                <em>{achievement.unlocked ? "Получено" : "Впереди"}</em>
              </span>
            </article>
          ))}
        </div>
      </section>
      <p className="learning-map-footnote">Достижения открываются за пройденные уроки и проверенные знания. Сами знания важнее количества баллов.</p>
    </section>
  );
}
