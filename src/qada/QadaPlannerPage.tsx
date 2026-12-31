import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageProvider";
import LanguageSwitcher from "../i18n/LanguageSwitcher";
import {
  MAX_DAILY_TARGET,
  MAX_ENTRY_QUANTITY,
  MAX_ESTIMATE,
  QADA_PRAYERS,
  addQadaEntry,
  adjustRemainingEstimate,
  createQadaState,
  deleteQadaEntry,
  getCompletedInPeriod,
  getPlanEstimate,
  getRemainingForPrayer,
  getRemainingCounts,
  getTotalCompleted,
  getTotalRemaining,
  updateQadaEntry,
  updateQadaPlan,
  type QadaEntry,
  type QadaPeriod,
  type QadaPrayer,
  type QadaState,
} from "./domain";
import { readQadaState, removeQadaState, saveQadaState } from "./storage";
import "./qada-planner.css";

type SetupFields = Record<QadaPrayer, string>;
type HistoryView = "calendar" | "list";
type EstimateEditor = { prayer: QadaPrayer; value: string } | null;

const PRAYER_LABELS = {
  ru: { fajr: "Фаджр", dhuhr: "Зухр", asr: "Аср", maghrib: "Магриб", isha: "Иша" },
  en: { fajr: "Fajr", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha" },
} as const;

const EMPTY_SETUP: SetupFields = {
  fajr: "", dhuhr: "", asr: "", maghrib: "", isha: "",
};

function localToday(now = new Date()): string {
  return [
    String(now.getFullYear()).padStart(4, "0"),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function partsOfDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

function createUtcDate(year: number, monthIndex: number, day: number, hour = 0): Date {
  const value = new Date(0);
  value.setUTCHours(hour, 0, 0, 0);
  value.setUTCFullYear(year, monthIndex, day);
  return value;
}

function formatDate(value: string, locale: string): string {
  const { year, month, day } = partsOfDate(value);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(createUtcDate(year, month - 1, day, 12));
}

function formatMonth(value: string, locale: string): string {
  const { year, month } = partsOfDate(`${value}-01`);
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(createUtcDate(year, month - 1, 1, 12));
}

function addCalendarDays(value: string, days: number): string {
  const { year, month, day } = partsOfDate(value);
  const date = createUtcDate(year, month - 1, day + days);
  return [
    String(date.getUTCFullYear()).padStart(4, "0"),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function shiftMonth(value: string, amount: number): string {
  const [year, month] = value.split("-").map(Number);
  const date = createUtcDate(year, month - 1 + amount, 1);
  return [
    String(date.getUTCFullYear()).padStart(4, "0"),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
  ].join("-");
}

function buildMonthCells(value: string): Array<string | null> {
  const [year, month] = value.split("-").map(Number);
  const firstDay = createUtcDate(year, month - 1, 1).getUTCDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = createUtcDate(year, month, 0).getUTCDate();
  const cells: Array<string | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) =>
      `${value}-${String(index + 1).padStart(2, "0")}`
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function makeId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // Older browsers fall back to a timestamp plus a random suffix.
  }
  return `qada-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseWholeNumber(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

function getPeriodStart(period: QadaPeriod, today: string): string {
  if (period === "7-days") return addCalendarDays(today, -6);
  if (period === "30-days") return addCalendarDays(today, -29);
  if (period === "this-month") return `${today.slice(0, 7)}-01`;
  return "0001-01-01";
}

function isEntryInPeriod(entry: QadaEntry, period: QadaPeriod, today: string): boolean {
  return entry.completedOn >= getPeriodStart(period, today) && entry.completedOn <= today;
}

export default function QadaPlannerPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isRussian = language === "ru";
  const locale = isRussian ? "ru-RU" : "en-GB";
  const labels = PRAYER_LABELS[language];
  const [now, setNow] = useState(() => Date.now());
  const today = localToday(new Date(now));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const [initialLoad] = useState(() => readQadaState());
  const [state, setState] = useState<QadaState | null>(() => initialLoad.state);
  const [setupFields, setSetupFields] = useState<SetupFields>({ ...EMPTY_SETUP });
  const [setupError, setSetupError] = useState("");
  const [entryDraft, setEntryDraft] = useState({
    prayer: "fajr" as QadaPrayer,
    quantity: "1",
    completedOn: today,
  });
  const [entryError, setEntryError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [estimateEditor, setEstimateEditor] = useState<EstimateEditor>(null);
  const [estimateError, setEstimateError] = useState("");
  const [planEnabled, setPlanEnabled] = useState(() => initialLoad.state?.plan.enabled ?? false);
  const [planTarget, setPlanTarget] = useState(() =>
    initialLoad.state?.plan.dailyTarget?.toString() ?? ""
  );
  const [planError, setPlanError] = useState("");
  const [period, setPeriod] = useState<QadaPeriod>("this-month");
  const [historyView, setHistoryView] = useState<HistoryView>("calendar");
  const [calendarMonth, setCalendarMonth] = useState(today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(today);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [storageWarning, setStorageWarning] = useState(
    initialLoad.status === "unavailable"
      ? (isRussian
        ? "Браузер не разрешил локальное хранение. Изменения могут не сохраниться после закрытия вкладки."
        : "The browser did not allow local storage. Changes may not remain after closing the tab.")
      : "",
  );

  const copy = isRussian
    ? {
        back: "Все направления",
        eyebrow: "ЛИЧНЫЙ УЧЁТ",
        title: "Планер каза-намазов",
        intro: "Записывай собственные оценки и выполненные молитвы. Ничего не рассчитывается по возрасту или другим личным данным.",
        scope: "Это личный органайзер, не фетва и не определение религиозной обязанности. Приложение не назначает порядок, норму или срок. По умолчанию учитываются пять обязательных намазов; Витр не добавлен.",
        storage: "Данные сохраняются только в этом браузере на устройстве. Они не отправляются в аккаунт, аналитику или сторонние сервисы.",
        privacy: "Перед очисткой данных браузера или сменой устройства экспортируй резервную копию.",
        entryDateHint: "Дата записи не может быть раньше дня начала учёта.",
        resetStorageFailed: "Браузер не разрешил удалить локальные данные. Записи остались на экране и в хранилище.",
        estimatesTitle: "Твоя оценка остатка",
        estimatesIntro: "Введи число по каждому намазу. Ноль — тоже допустимая оценка. Мы не предлагаем значения за тебя.",
        initialEstimate: "Осталось, по твоей оценке",
        startButton: "Сохранить мою оценку",
        setupSuccess: "Твоя оценка сохранена на этом устройстве.",
        quantityInvalid: "Укажи целое число от 1 до 10 000.",
        integerOnly: "Укажи целое число от 0 до 1 000 000 для каждого намаза.",
        localInvalid: "Найденные локальные данные повреждены или созданы другой версией. Они не перезаписаны. Начало нового учёта заменит эти данные.",
        storageUnavailable: "Браузер не разрешил сохранить данные. В этой сессии они могут работать, но после закрытия вкладки не сохранятся.",
        totalRemaining: "Всего осталось по твоей оценке",
        totalCompleted: "Отмечено выполненными",
        prayers: "По каждому намазу",
        remaining: "Остаток",
        completed: "Записано выполненными",
        changeEstimate: "Изменить остаток",
        saveEstimate: "Сохранить остаток",
        cancel: "Отмена",
        estimateHint: "Корректировка изменит только твою оценку остатка. История выполненных записей сохранится.",
        estimateInvalid: "Укажи целое число от 0 до 1 000 000.",
        planTitle: "Мой темп",
        planToggle: "Показывать ориентир по моему темпу",
        dailyTarget: "Сколько каза-намазов в день ты сам выбираешь",
        planSave: "Сохранить темп",
        planDisabled: "Ориентир выключен. История и остатки не меняются.",
        planInvalid: "Укажи целое число от 1 до 1 000.",
        approximate: "При выбранном темпе это примерно",
        days: "дн.",
        estimatedDate: "Ориентировочная дата",
        noDeadline: "Это только математический ориентир, не религиозный срок или обязательство. Темп можно менять или поставить на паузу.",
        historyTitle: "История",
        completedInPeriod: "Записано за выбранный период",
        periodAll: "Всё время",
        period7: "7 дней",
        period30: "30 дней",
        periodMonth: "Этот месяц",
        calendar: "Календарь",
        list: "Список",
        previousMonth: "Предыдущий месяц",
        nextMonth: "Следующий месяц",
        noDayEntries: "На эту дату записей нет.",
        noEntries: "Записей пока нет. Добавь выполненную молитву, когда будешь готов.",
        addEntry: "Добавить запись",
        editEntry: "Изменить запись",
        prayer: "Намаз",
        quantity: "Количество",
        date: "Дата выполнения",
        saveEntry: "Сохранить запись",
        edit: "Изменить",
        delete: "Удалить",
        confirmDelete: "Удалить эту запись из истории? Остаток будет пересчитан.",
        confirm: "Удалить запись",
        export: "Экспортировать резервную копию",
        exportDone: "Резервная копия подготовлена.",
        reset: "Сбросить весь учёт",
        resetQuestion: "Удалить оценки, план и всю историю с этого устройства?",
        resetDone: "Локальный учёт удалён.",
        startAgain: "Начать новый учёт",
        close: "Закрыть",
        entrySuccess: "Запись сохранена.",
        estimateSuccess: "Оценка остатка обновлена.",
        planSuccess: "Твой темп сохранён.",
        periodNoEntries: "За выбранный период записей нет.",
      }
    : {
        back: "All directions",
        eyebrow: "PERSONAL RECORD",
        title: "Qada prayer planner",
        intro: "Record your own estimates and completed prayers. Nothing is calculated from your age or other personal details.",
        scope: "This is a personal organiser, not a fatwa or a determination of religious duties. The app does not set an order, quota, or deadline. The default tracker includes the five obligatory prayers; Witr is not included.",
        storage: "Your data is saved only in this browser on this device. It is not sent to an account, analytics, or third-party services.",
        privacy: "Export a backup before clearing browser data or changing devices.",
        entryDateHint: "An entry date cannot be earlier than the day tracking started.",
        resetStorageFailed: "The browser did not allow local data to be removed. Your records remain on screen and in storage.",
        estimatesTitle: "Your remaining estimate",
        estimatesIntro: "Enter a number for each prayer. Zero is also a valid estimate. We do not suggest numbers for you.",
        initialEstimate: "Remaining by your estimate",
        startButton: "Save my estimate",
        setupSuccess: "Your estimate was saved on this device.",
        quantityInvalid: "Enter a whole number from 1 to 10,000.",
        integerOnly: "Enter a whole number from 0 to 1,000,000 for each prayer.",
        localInvalid: "Saved local data is damaged or from another version. It has not been overwritten. Starting a new record will replace it.",
        storageUnavailable: "The browser did not allow local storage. The planner may work for this session, but changes will not remain after closing the tab.",
        totalRemaining: "Total remaining by your estimate",
        totalCompleted: "Marked as completed",
        prayers: "By prayer",
        remaining: "Remaining",
        completed: "Recorded as completed",
        changeEstimate: "Change remaining",
        saveEstimate: "Save remaining",
        cancel: "Cancel",
        estimateHint: "This correction changes only your remaining estimate. Your completed-entry history stays intact.",
        estimateInvalid: "Enter a whole number from 0 to 1,000,000.",
        planTitle: "My pace",
        planToggle: "Show an estimate based on my pace",
        dailyTarget: "How many qada prayers per day you choose",
        planSave: "Save pace",
        planDisabled: "The estimate is off. Your history and remaining counts are unchanged.",
        planInvalid: "Enter a whole number from 1 to 1,000.",
        approximate: "At the pace you chose, this is about",
        days: "days",
        estimatedDate: "Estimated date",
        noDeadline: "This is only a mathematical estimate, not a religious deadline or obligation. You can change or pause your pace.",
        historyTitle: "History",
        completedInPeriod: "Recorded in selected period",
        periodAll: "All time",
        period7: "7 days",
        period30: "30 days",
        periodMonth: "This month",
        calendar: "Calendar",
        list: "List",
        previousMonth: "Previous month",
        nextMonth: "Next month",
        noDayEntries: "There are no entries for this date.",
        noEntries: "No entries yet. Add a completed prayer when you are ready.",
        addEntry: "Add entry",
        editEntry: "Edit entry",
        prayer: "Prayer",
        quantity: "Quantity",
        date: "Completion date",
        saveEntry: "Save entry",
        edit: "Edit",
        delete: "Delete",
        confirmDelete: "Remove this entry from your history? The remaining count will be recalculated.",
        confirm: "Delete entry",
        export: "Export backup",
        exportDone: "Backup prepared.",
        reset: "Reset all records",
        resetQuestion: "Delete estimates, plan, and all history from this device?",
        resetDone: "Local records deleted.",
        startAgain: "Start a new record",
        close: "Close",
        entrySuccess: "Entry saved.",
        estimateSuccess: "Remaining estimate updated.",
        planSuccess: "Your pace was saved.",
        periodNoEntries: "There are no entries for this period.",
      };

  useEffect(() => {
    const previousTitle = document.title;
    document.title = isRussian ? "Планер каза-намазов | ALIFLY" : "Qada prayer planner | ALIFLY";
    return () => { document.title = previousTitle; };
  }, [isRussian]);

  const prayerNames = labels;
  const remainingCounts = state ? getRemainingCounts(state) : null;
  const totalRemaining = state ? getTotalRemaining(state) : 0;
  const totalCompleted = state ? getTotalCompleted(state) : 0;
  const completedInPeriod = state ? getCompletedInPeriod(state, period, today) : 0;
  const planEstimate = state ? getPlanEstimate(state, today) : null;

  const periodEntries = useMemo(() => {
    if (!state) return [];
    return state.entries
      .filter((entry) => isEntryInPeriod(entry, period, today))
      .sort((a, b) => b.completedOn.localeCompare(a.completedOn) || b.id.localeCompare(a.id));
  }, [state, period, today]);

  const calendarEntries = useMemo(() => {
    if (!state) return [];
    return periodEntries.filter((entry) => entry.completedOn.startsWith(calendarMonth));
  }, [periodEntries, calendarMonth, state]);

  const selectedDayEntries = useMemo(
    () => periodEntries.filter((entry) => entry.completedOn === selectedDate),
    [periodEntries, selectedDate],
  );

  const monthCells = useMemo(() => buildMonthCells(calendarMonth), [calendarMonth]);
  const entriesByDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of calendarEntries) {
      counts.set(entry.completedOn, (counts.get(entry.completedOn) ?? 0) + entry.quantity);
    }
    return counts;
  }, [calendarEntries]);

  const monthCanGoBack = state
    ? calendarMonth > state.startedOn.slice(0, 7)
    : false;
  const monthCanGoForward = calendarMonth < today.slice(0, 7);

  const persist = (next: QadaState) => {
    setState(next);
    if (!saveQadaState(next)) setStorageWarning(copy.storageUnavailable);
    else setStorageWarning("");
    setStatusMessage("");
  };

  const handleSetup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const counts = {} as Record<QadaPrayer, number>;
    for (const prayer of QADA_PRAYERS) {
      const parsed = parseWholeNumber(setupFields[prayer], 0, MAX_ESTIMATE);
      if (parsed === null) {
        setSetupError(copy.integerOnly);
        return;
      }
      counts[prayer] = parsed;
    }

    const result = createQadaState(counts, today);
    if (!result.ok) {
      setSetupError(copy.integerOnly);
      return;
    }

    persist(result.state);
    setSetupError("");
    setSetupFields({ ...EMPTY_SETUP });
    setStatusMessage(copy.setupSuccess);
  };

  const handleEntrySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!state) return;

    const quantity = parseWholeNumber(entryDraft.quantity, 1, MAX_ENTRY_QUANTITY);
    if (quantity === null) {
      setEntryError(copy.quantityInvalid);
      return;
    }

    const entry: QadaEntry = {
      id: editingId ?? makeId(),
      prayer: entryDraft.prayer,
      quantity,
      completedOn: entryDraft.completedOn,
    };

    const result = editingId
      ? updateQadaEntry(state, editingId, entry)
      : addQadaEntry(state, entry);

    if (!result.ok) {
      setEntryError(
        result.reason === "date-before-start"
          ? (isRussian ? "Дата не может быть раньше начала учёта." : "The date cannot be before tracking started.")
          : result.reason === "invalid-date"
            ? (isRussian ? "Проверь дату." : "Check the date.")
            : copy.integerOnly,
      );
      return;
    }

    persist(result.state);
    setEntryError("");
    setEditingId(null);
    setSelectedDate(entry.completedOn);
    setCalendarMonth(entry.completedOn.slice(0, 7));
    setEntryDraft({ prayer: "fajr", quantity: "1", completedOn: entry.completedOn });
    setStatusMessage(copy.entrySuccess);
  };

  const startEditingEntry = (entry: QadaEntry) => {
    setEditingId(entry.id);
    setEntryDraft({
      prayer: entry.prayer,
      quantity: String(entry.quantity),
      completedOn: entry.completedOn,
    });
    setEntryError("");
    setStatusMessage("");
  };

  const cancelEditingEntry = () => {
    setEditingId(null);
    setEntryDraft({ prayer: "fajr", quantity: "1", completedOn: selectedDate });
    setEntryError("");
  };

  const handleEstimateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!state || !estimateEditor) return;
    const value = parseWholeNumber(estimateEditor.value, 0, MAX_ESTIMATE);
    if (value === null) {
      setEstimateError(copy.estimateInvalid);
      return;
    }
    const result = adjustRemainingEstimate(
      state,
      estimateEditor.prayer,
      value,
      makeId(),
      today,
    );
    if (!result.ok) {
      setEstimateError(copy.estimateInvalid);
      return;
    }
    persist(result.state);
    setEstimateEditor(null);
    setEstimateError("");
    setStatusMessage(copy.estimateSuccess);
  };

  const handlePlanSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!state) return;
    const target = planTarget.trim() === ""
      ? null
      : parseWholeNumber(planTarget, 1, MAX_DAILY_TARGET);

    if (planEnabled && target === null) {
      setPlanError(copy.planInvalid);
      return;
    }

    const result = updateQadaPlan(state, planEnabled, target);
    if (!result.ok) {
      setPlanError(copy.planInvalid);
      return;
    }
    persist(result.state);
    setPlanError("");
    setStatusMessage(copy.planSuccess);
  };

  const handleDeleteEntry = () => {
    if (!state || !deleteConfirmId) return;
    const result = deleteQadaEntry(state, deleteConfirmId);
    if (result.ok) persist(result.state);
    setDeleteConfirmId(null);
  };

  const exportBackup = () => {
    if (!state) return;
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `alifly-qada-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    setStatusMessage(copy.exportDone);
  };

  const handleReset = () => {
    if (!removeQadaState()) {
      setStorageWarning(copy.resetStorageFailed);
      setResetConfirmOpen(false);
      return;
    }
    setState(null);
    setResetConfirmOpen(false);
    setPlanEnabled(false);
    setPlanTarget("");
    setPeriod("this-month");
    setHistoryView("calendar");
    setCalendarMonth(today.slice(0, 7));
    setSelectedDate(today);
    setStatusMessage(copy.resetDone);
    setStorageWarning("");
  };

  const periodOptions: Array<{ value: QadaPeriod; label: string }> = [
    { value: "all", label: copy.periodAll },
    { value: "7-days", label: copy.period7 },
    { value: "30-days", label: copy.period30 },
    { value: "this-month", label: copy.periodMonth },
  ];

  const weekdayLabels = isRussian
    ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
    : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <main className="qada-page">
      <div className="qada-container">
        <header className="qada-header">
          <button className="qada-back" type="button" onClick={() => navigate("/")}>
            <span aria-hidden="true">←</span> {copy.back}
          </button>
          <a className="qada-brand" href={import.meta.env.BASE_URL} aria-label="ALIFLY — home">ALIFLY</a>
          <LanguageSwitcher />
        </header>

        <section className="qada-intro" aria-labelledby="qada-title">
          <p className="qada-eyebrow">{copy.eyebrow}</p>
          <h1 id="qada-title">{copy.title}</h1>
          <p>{copy.intro}</p>
        </section>

        <div className="qada-notes">
          <p>{copy.scope}</p>
          <p>{copy.storage} {copy.privacy}</p>
        </div>

        {initialLoad.status === "invalid" && !state && (
          <div className="qada-alert" role="alert">{copy.localInvalid}</div>
        )}
        {storageWarning && <div className="qada-alert" role="status">{storageWarning}</div>}
        {statusMessage && <p className="qada-status" role="status">{statusMessage}</p>}

        {!state ? (
          <section className="qada-card qada-setup" aria-labelledby="qada-estimates-title">
            <div className="qada-section-heading">
              <h2 id="qada-estimates-title">{copy.estimatesTitle}</h2>
            </div>
            <p className="qada-muted">{copy.estimatesIntro}</p>

            <form onSubmit={handleSetup}>
              <div className="qada-estimate-grid">
                {QADA_PRAYERS.map((prayer) => (
                  <label className="qada-field" key={prayer}>
                    <span>{prayerNames[prayer]}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={MAX_ESTIMATE}
                      step={1}
                      required
                      value={setupFields[prayer]}
                      onChange={(event) => setSetupFields((previous) => ({
                        ...previous,
                        [prayer]: event.target.value,
                      }))}
                    />
                  </label>
                ))}
              </div>
              {setupError && <p className="qada-error" role="alert">{setupError}</p>}
              <button className="qada-primary-button" type="submit">{copy.startButton}</button>
            </form>
          </section>
        ) : (
          <>
            <section className="qada-card qada-summary" aria-labelledby="qada-summary-title">
              <div>
                <p className="qada-summary-label">{copy.totalRemaining}</p>
                <h2 id="qada-summary-title" className="qada-total" aria-live="polite">
                  {totalRemaining.toLocaleString(locale)}
                </h2>
              </div>
              <div className="qada-summary-secondary">
                <span>{copy.totalCompleted}</span>
                <strong>{totalCompleted.toLocaleString(locale)}</strong>
              </div>
            </section>

            <section className="qada-card" aria-labelledby="qada-prayers-title">
              <div className="qada-section-heading">
                <h2 id="qada-prayers-title">{copy.prayers}</h2>
              </div>
              <div className="qada-prayer-grid">
                {QADA_PRAYERS.map((prayer) => (
                  <article className="qada-prayer-card" key={prayer}>
                    <div className="qada-prayer-card-heading">
                      <h3>{prayerNames[prayer]}</h3>
                      <span>{copy.remaining}</span>
                    </div>
                    <strong className="qada-prayer-remaining">
                      {remainingCounts?.[prayer].toLocaleString(locale)}
                    </strong>
                    <p>{copy.completed}: {state.entries
                      .filter((entry) => entry.prayer === prayer)
                      .reduce((sum, entry) => sum + entry.quantity, 0)
                      .toLocaleString(locale)}</p>
                    <button
                      className="qada-text-button"
                      type="button"
                      onClick={() => {
                        setEstimateEditor({
                          prayer,
                          value: String(getRemainingForPrayer(state, prayer)),
                        });
                        setEstimateError("");
                      }}
                    >
                      {copy.changeEstimate}
                    </button>
                  </article>
                ))}
              </div>

              {estimateEditor && (
                <form className="qada-inline-editor" onSubmit={handleEstimateSubmit}>
                  <label className="qada-field">
                    <span>{prayerNames[estimateEditor.prayer]} · {copy.remaining}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={MAX_ESTIMATE}
                      step={1}
                      required
                      value={estimateEditor.value}
                      onChange={(event) => setEstimateEditor({
                        ...estimateEditor,
                        value: event.target.value,
                      })}
                    />
                  </label>
                  <p className="qada-muted">{copy.estimateHint}</p>
                  {estimateError && <p className="qada-error" role="alert">{estimateError}</p>}
                  <div className="qada-actions">
                    <button className="qada-primary-button qada-button-small" type="submit">{copy.saveEstimate}</button>
                    <button className="qada-secondary-button" type="button" onClick={() => setEstimateEditor(null)}>{copy.cancel}</button>
                  </div>
                </form>
              )}
            </section>

            <section className="qada-card" aria-labelledby="qada-plan-title">
              <div className="qada-section-heading">
                <h2 id="qada-plan-title">{copy.planTitle}</h2>
              </div>
              <form onSubmit={handlePlanSubmit}>
                <label className="qada-switch">
                  <input
                    type="checkbox"
                    checked={planEnabled}
                    onChange={(event) => setPlanEnabled(event.target.checked)}
                  />
                  <span>{copy.planToggle}</span>
                </label>

                <div className="qada-plan-controls">
                  <label className="qada-field">
                    <span>{copy.dailyTarget}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={MAX_DAILY_TARGET}
                      step={1}
                      value={planTarget}
                      onChange={(event) => setPlanTarget(event.target.value)}
                    />
                  </label>
                  <button className="qada-secondary-button" type="submit">{copy.planSave}</button>
                </div>
                {planError && <p className="qada-error" role="alert">{planError}</p>}
              </form>

              {planEstimate ? (
                <div className="qada-plan-result" aria-live="polite">
                  <p>{copy.approximate} <strong>{planEstimate.days.toLocaleString(locale)} {copy.days}</strong>.</p>
                  <p>{copy.estimatedDate}: <strong>{formatDate(planEstimate.estimatedDate, locale)}</strong></p>
                  <small>{copy.noDeadline}</small>
                </div>
              ) : (
                <p className="qada-muted qada-plan-disabled">{copy.planDisabled}</p>
              )}
            </section>

            <section className="qada-card" aria-labelledby="qada-entry-title">
              <div className="qada-section-heading">
                <h2 id="qada-entry-title">{editingId ? copy.editEntry : copy.addEntry}</h2>
              </div>
              <form className="qada-entry-form" onSubmit={handleEntrySubmit}>
                <label className="qada-field">
                  <span>{copy.prayer}</span>
                  <select
                    value={entryDraft.prayer}
                    onChange={(event) => setEntryDraft((previous) => ({
                      ...previous,
                      prayer: event.target.value as QadaPrayer,
                    }))}
                  >
                    {QADA_PRAYERS.map((prayer) => (
                      <option key={prayer} value={prayer}>{prayerNames[prayer]}</option>
                    ))}
                  </select>
                </label>
                <label className="qada-field">
                  <span>{copy.quantity}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_ENTRY_QUANTITY}
                    step={1}
                    required
                    value={entryDraft.quantity}
                    onChange={(event) => setEntryDraft((previous) => ({
                      ...previous,
                      quantity: event.target.value,
                    }))}
                  />
                </label>
                <label className="qada-field qada-field-date">
                  <span>{copy.date}</span>
                  <input
                    type="date"
                    required
                    min={state.startedOn}
                    max={today}
                    value={entryDraft.completedOn}
                    onChange={(event) => setEntryDraft((previous) => ({
                      ...previous,
                      completedOn: event.target.value,
                    }))}
                  />
                  <small className="qada-field-hint">{copy.entryDateHint}</small>
                </label>
                {entryError && <p className="qada-error qada-form-wide" role="alert">{entryError}</p>}
                <div className="qada-actions qada-form-wide">
                  <button className="qada-primary-button qada-button-small" type="submit">{copy.saveEntry}</button>
                  {editingId && (
                    <button className="qada-secondary-button" type="button" onClick={cancelEditingEntry}>{copy.cancel}</button>
                  )}
                </div>
              </form>
            </section>

            <section className="qada-card" aria-labelledby="qada-history-title">
              <div className="qada-section-heading qada-history-heading">
                <h2 id="qada-history-title">{copy.historyTitle}</h2>
                <label className="qada-period-select">
                  <span>{copy.completedInPeriod}</span>
                  <select value={period} onChange={(event) => setPeriod(event.target.value as QadaPeriod)}>
                    {periodOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="qada-period-summary">
                <strong>{completedInPeriod.toLocaleString(locale)}</strong>
                <span>{copy.completedInPeriod.toLowerCase()}</span>
              </div>
              <div className="qada-view-switch" role="group" aria-label={copy.historyTitle}>
                <button
                  type="button"
                  aria-pressed={historyView === "calendar"}
                  onClick={() => setHistoryView("calendar")}
                >
                  {copy.calendar}
                </button>
                <button
                  type="button"
                  aria-pressed={historyView === "list"}
                  onClick={() => setHistoryView("list")}
                >
                  {copy.list}
                </button>
              </div>

              {historyView === "calendar" ? (
                <div className="qada-calendar">
                  <div className="qada-calendar-heading">
                    <button
                      type="button"
                      aria-label={copy.previousMonth}
                      disabled={!monthCanGoBack}
                      onClick={() => {
                        const previousMonth = shiftMonth(calendarMonth, -1);
                        const firstOfMonth = previousMonth + "-01";
                        setCalendarMonth(previousMonth);
                        setSelectedDate(firstOfMonth < state.startedOn ? state.startedOn : firstOfMonth);
                      }}
                    >←</button>
                    <h3>{formatMonth(calendarMonth, locale)}</h3>
                    <button
                      type="button"
                      aria-label={copy.nextMonth}
                      disabled={!monthCanGoForward}
                      onClick={() => {
                        setCalendarMonth((month) => shiftMonth(month, 1));
                        setSelectedDate((date) => shiftMonth(date.slice(0, 7), 1) + "-01");
                      }}
                    >→</button>
                  </div>
                  <div className="qada-calendar-weekdays" aria-hidden="true">
                    {weekdayLabels.map((weekday) => <span key={weekday}>{weekday}</span>)}
                  </div>
                  <div className="qada-calendar-grid">
                    {monthCells.map((date, index) => {
                      if (!date) return <span className="qada-calendar-blank" key={`blank-${index}`} aria-hidden="true" />;
                      const count = entriesByDay.get(date) ?? 0;
                      const day = partsOfDate(date).day;
                      const isSelected = selectedDate === date;
                      return (
                        <button
                          className={`qada-calendar-day${isSelected ? " is-selected" : ""}${count ? " has-entries" : ""}`}
                          type="button"
                          key={date}
                          aria-pressed={isSelected}
                          disabled={date < state.startedOn || date > today}
                          aria-label={`${formatDate(date, locale)}, ${count} ${isRussian ? "каза-намазов" : "qada prayers"}`}
                          onClick={() => {
                            setSelectedDate(date);
                            setEntryDraft((previous) => ({ ...previous, completedOn: date }));
                          }}
                        >
                          <span>{day}</span>
                          {count > 0 && <small>{count.toLocaleString(locale)}</small>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="qada-selected-date">
                    <h3>{formatDate(selectedDate, locale)}</h3>
                    {selectedDayEntries.length === 0 ? (
                      <p className="qada-muted">{copy.noDayEntries}</p>
                    ) : (
                      <EntryList
                        entries={selectedDayEntries}
                        labels={prayerNames}
                        formatDate={formatDate}
                        locale={locale}
                        isRussian={isRussian}
                        copy={copy}
                        deleteConfirmId={deleteConfirmId}
                        setDeleteConfirmId={setDeleteConfirmId}
                        onEdit={startEditingEntry}
                        onDelete={handleDeleteEntry}
                      />
                    )}
                  </div>
                </div>
              ) : (
                periodEntries.length === 0 ? (
                  <p className="qada-muted">{copy.noEntries}</p>
                ) : (
                  <EntryList
                    entries={periodEntries}
                    labels={prayerNames}
                    formatDate={formatDate}
                    locale={locale}
                    isRussian={isRussian}
                    copy={copy}
                    deleteConfirmId={deleteConfirmId}
                    setDeleteConfirmId={setDeleteConfirmId}
                    onEdit={startEditingEntry}
                    onDelete={handleDeleteEntry}
                  />
                )
              )}

              {deleteConfirmId && (
                <div className="qada-confirm-panel" role="alertdialog" aria-modal="false" aria-label={copy.confirmDelete}>
                  <p>{copy.confirmDelete}</p>
                  <div className="qada-actions">
                    <button className="qada-danger-button" type="button" onClick={handleDeleteEntry}>{copy.confirm}</button>
                    <button className="qada-secondary-button" type="button" onClick={() => setDeleteConfirmId(null)}>{copy.cancel}</button>
                  </div>
                </div>
              )}
            </section>

            <section className="qada-card qada-data-controls" aria-label={copy.privacy}>
              <button className="qada-secondary-button" type="button" onClick={exportBackup}>{copy.export}</button>
              {!resetConfirmOpen ? (
                <button className="qada-danger-text" type="button" onClick={() => setResetConfirmOpen(true)}>{copy.reset}</button>
              ) : (
                <div className="qada-confirm-panel" role="alertdialog" aria-modal="false" aria-label={copy.resetQuestion}>
                  <p>{copy.resetQuestion}</p>
                  <div className="qada-actions">
                    <button className="qada-danger-button" type="button" onClick={handleReset}>{copy.confirm}</button>
                    <button className="qada-secondary-button" type="button" onClick={() => setResetConfirmOpen(false)}>{copy.cancel}</button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {!state && (
          <div className="qada-setup-footer">
            <button type="button" className="qada-text-button" onClick={() => navigate("/")}>{copy.back}</button>
          </div>
        )}

        <footer className="qada-footer">
          <span>ALIFLY</span>
          <span>{isRussian ? "Бесплатно · Без рекламы" : "Free · No ads"}</span>
        </footer>
      </div>
    </main>
  );
}

interface EntryListProps {
  entries: QadaEntry[];
  labels: Record<QadaPrayer, string>;
  formatDate: (value: string, locale: string) => string;
  locale: string;
  isRussian: boolean;
  copy: Record<string, string>;
  deleteConfirmId: string | null;
  setDeleteConfirmId: (id: string | null) => void;
  onEdit: (entry: QadaEntry) => void;
  onDelete: () => void;
}

function EntryList({
  entries,
  labels,
  formatDate,
  locale,
  isRussian,
  copy,
  deleteConfirmId,
  setDeleteConfirmId,
  onEdit,
  onDelete,
}: EntryListProps) {
  return (
    <ul className="qada-entry-list">
      {entries.map((entry) => (
        <li key={entry.id} className="qada-entry-item">
          <div className="qada-entry-info">
            <strong>{labels[entry.prayer]}</strong>
            <span>{formatDate(entry.completedOn, locale)}</span>
          </div>
          <span className="qada-entry-quantity">
            {entry.quantity.toLocaleString(locale)}
          </span>
          <div className="qada-entry-actions">
            <button className="qada-text-button" type="button" onClick={() => onEdit(entry)}>{copy.edit}</button>
            <button
              className="qada-danger-text"
              type="button"
              onClick={() => setDeleteConfirmId(entry.id)}
            >{copy.delete}</button>
          </div>
          {deleteConfirmId === entry.id && (
            <span className="qada-sr-only">
              {isRussian ? "Ожидает подтверждения удаления" : "Waiting for delete confirmation"}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
