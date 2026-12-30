import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageProvider";
import LanguageSwitcher from "../../i18n/LanguageSwitcher";
import { formatPrayerTime, getGregorianDateAtLocation, validatePrayerLocation } from "../domain/validation";
import { calculatePrayerTimes } from "../domain/calculate";
import type {
  AsrMadhab,
  HighLatitudeRuleId,
  PrayerCalculationMethodId,
  PrayerLocation,
} from "../domain/types";
import {
  resolveGeoNamesLocation,
  searchGeoNamesPlaces,
  type GeoNamesPlace,
} from "../location/geonames";
import "./prayer-times.css";

const SAVED_LOCATION_KEY = "alifly-prayer-location-v1";
const SAVED_SETTINGS_KEY = "alifly-prayer-settings-v1";
const GEONAMES_USERNAME = import.meta.env.VITE_GEONAMES_USERNAME ?? "";

const FALLBACK_TIME_ZONES = [
  "Africa/Cairo", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi",
  "America/Anchorage", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Mexico_City", "America/New_York", "America/Sao_Paulo", "Asia/Almaty",
  "Asia/Dhaka", "Asia/Dubai", "Asia/Jakarta", "Asia/Karachi", "Asia/Kathmandu",
  "Asia/Kolkata", "Asia/Riyadh", "Asia/Tashkent", "Asia/Tokyo", "Asia/Kuala_Lumpur",
  "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam", "Europe/Istanbul",
  "Europe/London", "Europe/Moscow", "Europe/Paris", "Europe/Vienna", "Pacific/Auckland",
  "UTC",
];

const METHOD_OPTIONS: Array<{ value: PrayerCalculationMethodId; labelRu: string; labelEn: string }> = [
  { value: "muslim-world-league", labelRu: "Мусульманская всемирная лига", labelEn: "Muslim World League" },
  { value: "egyptian", labelRu: "Египетское управление геодезии", labelEn: "Egyptian General Authority" },
  { value: "karachi", labelRu: "Карачи", labelEn: "Karachi" },
  { value: "umm-al-qura", labelRu: "Умм аль-Кура", labelEn: "Umm al-Qura" },
  { value: "dubai", labelRu: "Дубай", labelEn: "Dubai" },
  { value: "moonsighting-committee", labelRu: "Комитет наблюдения за луной", labelEn: "Moonsighting Committee" },
  { value: "north-america", labelRu: "Северная Америка (ISNA)", labelEn: "North America (ISNA)" },
  { value: "kuwait", labelRu: "Кувейт", labelEn: "Kuwait" },
  { value: "qatar", labelRu: "Катар", labelEn: "Qatar" },
  { value: "singapore", labelRu: "Сингапур", labelEn: "Singapore" },
  { value: "tehran", labelRu: "Тегеран", labelEn: "Tehran" },
  { value: "turkey", labelRu: "Турецкий расчётный пресет", labelEn: "Turkey calculation preset" },
];

function getAvailableTimeZones(): string[] {
  try {
    const intlWithTimeZones = Intl as typeof Intl & {
      supportedValuesOf?: (key: "timeZone") => string[];
    };
    const values = intlWithTimeZones.supportedValuesOf?.("timeZone");
    if (values?.length) return [...values, "UTC"];
  } catch {
    // Older browsers use the compact fallback list below.
  }
  return FALLBACK_TIME_ZONES;
}

const TIME_ZONE_OPTIONS = getAvailableTimeZones();

interface SavedPrayerSettings {
  methodId: PrayerCalculationMethodId | "";
  asrMadhab: AsrMadhab | "";
  highLatitudeRule: HighLatitudeRuleId | "";
}

function readRememberedSettings(): SavedPrayerSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_SETTINGS_KEY) || "{}") as Record<string, unknown>;
    return {
      methodId: METHOD_OPTIONS.some((option) => option.value === raw.methodId)
        ? raw.methodId as PrayerCalculationMethodId
        : "",
      asrMadhab: raw.asrMadhab === "hanafi" || raw.asrMadhab === "shafi"
        ? raw.asrMadhab
        : "",
      highLatitudeRule:
        raw.highLatitudeRule === "middle-of-the-night" ||
        raw.highLatitudeRule === "seventh-of-the-night" ||
        raw.highLatitudeRule === "twilight-angle"
          ? raw.highLatitudeRule
          : "",
    };
  } catch {
    return { methodId: "", asrMadhab: "", highLatitudeRule: "" };
  }
}

interface LocationDraft {
  label: string;
  latitude: string;
  longitude: string;
  timeZone: string;
}

function readRememberedLocation(): PrayerLocation | null {
  try {
    const raw = localStorage.getItem(SAVED_LOCATION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as PrayerLocation;
    return validatePrayerLocation(value) === null ? value : null;
  } catch {
    return null;
  }
}

function getInitialDraft(): LocationDraft {
  const suggestedZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return { label: "", latitude: "", longitude: "", timeZone: suggestedZone };
}

function getLocalToday(location: PrayerLocation, now: number) {
  return getGregorianDateAtLocation(new Date(now), location.timeZone);
}

function getFailureText(reason: string, isRussian: boolean): string {
  const ru: Record<string, string> = {
    "invalid-location": "Проверь название места, координаты и часовой пояс.",
    "invalid-date": "Не удалось определить календарную дату для этого места.",
    "invalid-time-zone-offset": "Часовой пояс не поддерживается для расчёта.",
    "unsupported-method": "Выбранный метод расчёта не поддерживается.",
    "unsupported-high-latitude-rule": "Выбранное правило высоких широт не поддерживается.",
    "unsupported-asr-madhab": "Не удалось определить настройку времени Асра.",
    "unavailable-for-date": "Для этого места и даты библиотека не смогла надёжно рассчитать все времена. Мы не будем подставлять приблизительные значения.",
  };
  const en: Record<string, string> = {
    "invalid-location": "Check the place name, coordinates, and time zone.",
    "invalid-date": "The local calendar date for this location could not be resolved.",
    "invalid-time-zone-offset": "This time-zone offset is not supported by the calculation engine.",
    "unsupported-method": "The selected calculation method is not supported.",
    "unsupported-high-latitude-rule": "The selected high-latitude rule is not supported.",
    "unsupported-asr-madhab": "The selected Asr setting could not be resolved.",
    "unavailable-for-date": "The engine could not reliably calculate every time for this location and date. No approximate values will be substituted.",
  };
  return (isRussian ? ru : en)[reason] ?? (isRussian ? "Расчёт недоступен." : "Calculation unavailable.");
}

export default function PrayerTimesPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isRussian = language === "ru";
  const locale = isRussian ? "ru-RU" : "en-GB";

  useEffect(() => {
    const previousTitle = document.title;
    document.title = isRussian ? "Время намазов | ALIFLY" : "Prayer times | ALIFLY";
    return () => { document.title = previousTitle; };
  }, [isRussian]);
  const copy = isRussian
    ? {
        back: "Все направления",
        eyebrow: "РАСПИСАНИЕ НАМАЗОВ",
        title: "Время намазов",
        intro: "Расчёт для выбранного места и даты. Время определяется по часовому поясу места, а не по настройкам телефона.",
        location: "Место",
        locationMissing: "Сначала укажи место, для которого рассчитать время.",
        useDeviceLocation: "Определить моё местоположение",
        deviceLocationNote: "Геолокация запрашивается только после нажатия. Координаты остаются в браузере.",
        citySearch: "Найти город",
        cityPlaceholder: "Например, Алматы или Rotterdam",
        search: "Найти",
        searchUnavailable: "Поиск городов пока отключён. Укажи координаты вручную или разреши браузеру определить местоположение.",
        searchError: "Не удалось найти город. Проверь запрос или попробуй позже.",
        noResults: "Города не найдены. Уточни название или страну.",
        citySearchPrivacy: "После нажатия поиска название города отправляется GeoNames. Координаты выбранного результата передаются туда только для определения часового пояса.",
        choosePlace: "Выбрать это место",
        resolving: "Определяем часовой пояс…",
        locationError: "Не удалось определить местоположение. Проверь разрешение браузера и попробуй ещё раз.",
        geolocationUnsupported: "Этот браузер не поддерживает определение местоположения.",
        manual: "Указать место вручную",
        placeName: "Название места",
        placeNamePlaceholder: "Город или населённый пункт",
        latitude: "Широта",
        longitude: "Долгота",
        timeZone: "Часовой пояс места",
        timeZoneHint: "Например: Europe/Amsterdam, Asia/Almaty, Africa/Cairo.",
        saveLocation: "Использовать это место",
        rememberLocation: "Запомнить место на этом устройстве",
        selectedPlace: "Выбрано",
        changePlace: "Изменить место",
        locationPrivacy: "Точное место не отправляется в аналитику и не сохраняется без твоего согласия.",
        settings: "Настройки расчёта",
        method: "Метод расчёта",
        methodPlaceholder: "Выбери метод",
        madhab: "Расчёт Асра",
        madhabPlaceholder: "Выбери вариант",
        hanafi: "Ханафитский",
        shafi: "Шафиитский / стандартный",
        highLatitude: "Правило для высоких широт",
        highLatitudePlaceholder: "Выбери правило",
        middleNight: "Середина ночи",
        seventhNight: "Одна седьмая ночи",
        twilightAngle: "Угол сумерек",
        settingsNote: "Разные методы и настройки могут давать разные результаты. Выбор сохраняется только на этом устройстве. Сверяй расписание с местной мечетью.",
        date: "Местная дата",
        timetable: "Пять обязательных намазов",
        fajr: "Фаджр",
        dhuhr: "Зухр",
        asr: "Аср",
        maghrib: "Магриб",
        isha: "Иша",
        calculationUnavailable: "Расписание пока недоступно",
        calculationNote: "Это астрономический расчёт, а не постановление и не гарантия совпадения с расписанием каждой мечети. Возможны местные поправки.",
        source: "Данные о городах и часовых поясах: GeoNames",
        emptySettings: "Выбери метод расчёта, вариант Асра и правило высоких широт, чтобы увидеть расписание.",
        timeZoneDevice: "Предложен часовой пояс устройства. Проверь, что он соответствует выбранному месту.",
        gpsAccuracy: "Точность определения местоположения примерно ±{meters} м. Проверь координаты перед расчётом.",
      }
    : {
        back: "All directions",
        eyebrow: "DAILY PRAYER SCHEDULE",
        title: "Prayer times",
        intro: "Calculated for the selected place and local date. The place's time zone is used, not your phone's time zone.",
        location: "Location",
        locationMissing: "Choose a place before calculating prayer times.",
        useDeviceLocation: "Use my current location",
        deviceLocationNote: "Location permission is requested only after you tap. Coordinates stay in this browser.",
        citySearch: "Find a city",
        cityPlaceholder: "For example, Almaty or Rotterdam",
        search: "Search",
        searchUnavailable: "City search is not available yet. Enter coordinates manually or use browser location.",
        searchError: "Could not find the city. Check the query or try again later.",
        noResults: "No cities found. Try a more specific name or country.",
        citySearchPrivacy: "After you submit a search, the city name is sent to GeoNames. Coordinates are sent only to resolve the selected place's time zone.",
        choosePlace: "Use this place",
        resolving: "Resolving time zone…",
        locationError: "Could not determine your location. Check browser permission and try again.",
        geolocationUnsupported: "This browser does not support geolocation.",
        manual: "Enter a place manually",
        placeName: "Place name",
        placeNamePlaceholder: "City or settlement",
        latitude: "Latitude",
        longitude: "Longitude",
        timeZone: "Place time zone",
        timeZoneHint: "For example: Europe/Amsterdam, Asia/Almaty, Africa/Cairo.",
        saveLocation: "Use this place",
        rememberLocation: "Remember this place on this device",
        selectedPlace: "Selected",
        changePlace: "Change place",
        locationPrivacy: "Precise location is not sent to analytics or saved without your consent.",
        settings: "Calculation settings",
        method: "Calculation method",
        methodPlaceholder: "Choose a method",
        madhab: "Asr calculation",
        madhabPlaceholder: "Choose an option",
        hanafi: "Hanafi",
        shafi: "Shafi'i / standard",
        highLatitude: "High-latitude rule",
        highLatitudePlaceholder: "Choose a rule",
        middleNight: "Middle of the night",
        seventhNight: "One seventh of the night",
        twilightAngle: "Twilight angle",
        settingsNote: "Different methods and settings can produce different results. Your choices are saved only on this device. Check against your local mosque timetable.",
        date: "Local date",
        timetable: "Five daily prayers",
        fajr: "Fajr",
        dhuhr: "Dhuhr",
        asr: "Asr",
        maghrib: "Maghrib",
        isha: "Isha",
        calculationUnavailable: "Schedule unavailable",
        calculationNote: "This is an astronomical calculation, not a religious ruling or a guarantee of matching every mosque's timetable. Local adjustments may apply.",
        source: "City and time-zone data: GeoNames",
        emptySettings: "Choose a calculation method, Asr option, and high-latitude rule to view the schedule.",
        timeZoneDevice: "The device time zone is suggested. Confirm that it matches the selected place.",
        gpsAccuracy: "Location accuracy is approximately ±{meters} m. Check the coordinates before calculating.",
      };

  const [location, setLocation] = useState<PrayerLocation | null>(() => readRememberedLocation());
  const [rememberLocation, setRememberLocation] = useState(() => Boolean(readRememberedLocation()));
  const [draft, setDraft] = useState<LocationDraft>(() => getInitialDraft());
  const [manualOpen, setManualOpen] = useState(() => !readRememberedLocation());
  const [cityQuery, setCityQuery] = useState("");
  const [cityResults, setCityResults] = useState<GeoNamesPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolvingLocation, setResolvingLocation] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [locationError, setLocationError] = useState("");
  const [initialSettings] = useState(readRememberedSettings);
  const [methodId, setMethodId] = useState<PrayerCalculationMethodId | "">(initialSettings.methodId);
  const [asrMadhab, setAsrMadhab] = useState<AsrMadhab | "">(initialSettings.asrMadhab);
  const [highLatitudeRule, setHighLatitudeRule] = useState<HighLatitudeRuleId | "">(initialSettings.highLatitudeRule);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      if (methodId && asrMadhab && highLatitudeRule) {
        localStorage.setItem(SAVED_SETTINGS_KEY, JSON.stringify({
          methodId,
          asrMadhab,
          highLatitudeRule,
        }));
      } else {
        localStorage.removeItem(SAVED_SETTINGS_KEY);
      }
    } catch {
      // Calculation settings remain usable for the current page when storage is unavailable.
    }
  }, [methodId, asrMadhab, highLatitudeRule]);

  const result = useMemo(() => {
    if (!location || !methodId || !asrMadhab || !highLatitudeRule) return null;
    const localDate = getLocalToday(location, now);
    if (!localDate) return { status: "unavailable" as const, reason: "invalid-date" as const };

    return calculatePrayerTimes({
      location,
      localDate,
      settings: { methodId, asrMadhab, highLatitudeRule },
    });
  }, [location, methodId, asrMadhab, highLatitudeRule, now]);

  const formatTime = (timestamp: number) =>
    formatPrayerTime(new Date(timestamp), location?.timeZone ?? "UTC", locale) ?? "—";

  const saveLocation = (nextLocation: PrayerLocation) => {
    setLocation(nextLocation);
    setCityResults([]);
    setLocationError("");
    setLocationMessage("");
    setManualOpen(false);
    if (rememberLocation) {
      try {
        localStorage.setItem(SAVED_LOCATION_KEY, JSON.stringify(nextLocation));
      } catch {
        setLocationMessage(isRussian
          ? "Место выбрано, но браузер не позволил сохранить его."
          : "The place is selected, but the browser could not save it.");
      }
    } else {
      try { localStorage.removeItem(SAVED_LOCATION_KEY); } catch { /* Local storage is optional. */ }
    }
  };

  const handleDeviceLocation = () => {
    setLocationError("");
    setLocationMessage("");
    if (!("geolocation" in navigator)) {
      setLocationError(copy.geolocationUnsupported);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        setDraft({
          label: copy.useDeviceLocation,
          latitude: position.coords.latitude.toFixed(5),
          longitude: position.coords.longitude.toFixed(5),
          timeZone: deviceTimeZone,
        });
        setManualOpen(true);
        const accuracy = Math.round(position.coords.accuracy);
        setLocationMessage(
          `${copy.timeZoneDevice} ${copy.gpsAccuracy.replace("{meters}", String(accuracy))}`,
        );
      },
      () => setLocationError(copy.locationError),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 60_000 },
    );
  };

  const handleCitySearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocationError("");
    setLocationMessage("");
    setCityResults([]);
    if (!GEONAMES_USERNAME) {
      setLocationError(copy.searchUnavailable);
      return;
    }

    setSearching(true);
    try {
      const results = await searchGeoNamesPlaces(cityQuery, GEONAMES_USERNAME, language);
      setCityResults(results);
      if (results.length === 0) setLocationMessage(copy.noResults);
    } catch {
      setLocationError(copy.searchError);
    } finally {
      setSearching(false);
    }
  };

  const handleChooseCity = async (place: GeoNamesPlace) => {
    setResolvingLocation(true);
    setLocationError("");
    setLocationMessage("");
    try {
      const resolved = await resolveGeoNamesLocation(place, GEONAMES_USERNAME);
      saveLocation(resolved);
    } catch {
      setLocationError(copy.searchError);
    } finally {
      setResolvingLocation(false);
    }
  };

  const handleRememberLocationChange = (checked: boolean) => {
    setRememberLocation(checked);
    try {
      if (checked && location) {
        localStorage.setItem(SAVED_LOCATION_KEY, JSON.stringify(location));
      } else if (!checked) {
        localStorage.removeItem(SAVED_LOCATION_KEY);
      }
    } catch {
      setLocationMessage(isRussian
        ? "Браузер не разрешил изменить сохранённое место."
        : "The browser could not update the saved place.");
    }
  };

  const handleManualLocation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextLocation: PrayerLocation = {
      label: draft.label.trim(),
      latitude: Number(draft.latitude),
      longitude: Number(draft.longitude),
      timeZone: draft.timeZone.trim(),
    };
    const validationError = validatePrayerLocation(nextLocation);
    if (validationError) {
      const message = isRussian
        ? "Проверь название места, широту, долготу и часовой пояс."
        : "Check the place name, latitude, longitude, and time zone.";
      setLocationError(message);
      return;
    }
    saveLocation(nextLocation);
  };

  const localDateLabel = location
    ? new Intl.DateTimeFormat(locale, {
        timeZone: location.timeZone,
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(now))
    : "";

  const prayers = [
    { id: "fajr", label: copy.fajr },
    { id: "dhuhr", label: copy.dhuhr },
    { id: "asr", label: copy.asr },
    { id: "maghrib", label: copy.maghrib },
    { id: "isha", label: copy.isha },
  ] as const;

  const nextPrayer = result?.status === "success"
    ? result.times.find(({ timestamp }) => timestamp > now)?.prayer ?? null
    : null;

  return (
    <main className="prayer-page" lang={language} dir="ltr">
      <div className="prayer-container">
        <header className="prayer-header">
          <button type="button" className="prayer-back" onClick={() => navigate("/")}>
            <span aria-hidden="true">←</span> {copy.back}
          </button>
          <a className="prayer-brand" href={import.meta.env.BASE_URL} aria-label="ALIFLY — home">ALIFLY</a>
          <LanguageSwitcher />
        </header>

        <section className="prayer-intro">
          <p className="prayer-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
        </section>

        <section className="prayer-card" aria-labelledby="prayer-location-heading">
          <div className="prayer-card-heading">
            <h2 id="prayer-location-heading">{copy.location}</h2>
            {location && <span className="prayer-location-selected">{copy.selectedPlace}</span>}
          </div>

          {location ? (
            <div className="prayer-selected-location">
              <strong>{location.label}</strong>
              <span>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)} · {location.timeZone}</span>
              <button
                type="button"
                className="prayer-text-button"
                onClick={() => {
                  setDraft({
                    label: location.label,
                    latitude: String(location.latitude),
                    longitude: String(location.longitude),
                    timeZone: location.timeZone,
                  });
                  setManualOpen(true);
                }}
              >
                {copy.changePlace}
              </button>
              <label className="prayer-checkbox">
                <input
                  type="checkbox"
                  checked={rememberLocation}
                  onChange={(event) => handleRememberLocationChange(event.target.checked)}
                />
                <span>{copy.rememberLocation}</span>
              </label>
            </div>
          ) : (
            <p className="prayer-subtle">{copy.locationMissing}</p>
          )}

          <button type="button" className="prayer-secondary-button" onClick={handleDeviceLocation}>
            <span aria-hidden="true">◎</span> {copy.useDeviceLocation}
          </button>
          <p className="prayer-help">{copy.deviceLocationNote}</p>

          {GEONAMES_USERNAME && (
            <form className="prayer-city-search" onSubmit={handleCitySearch}>
              <label htmlFor="prayer-city-query">{copy.citySearch}</label>
              <div className="prayer-inline-form">
                <input
                  id="prayer-city-query"
                  type="search"
                  maxLength={80}
                  minLength={2}
                  value={cityQuery}
                  onChange={(event) => setCityQuery(event.target.value)}
                  placeholder={copy.cityPlaceholder}
                />
                <button type="submit" disabled={!GEONAMES_USERNAME || searching || cityQuery.trim().length < 2}>
                  {searching ? "…" : copy.search}
                </button>
              </div>
              <p className="prayer-help">{!GEONAMES_USERNAME ? copy.searchUnavailable : copy.citySearchPrivacy}</p>
            </form>
  
  
          )}
          {cityResults.length > 0 && (
            <div className="prayer-city-results" aria-label={copy.citySearch}>
              {cityResults.map((place) => (
                <button
                  type="button"
                  key={place.geonameId}
                  onClick={() => void handleChooseCity(place)}
                  disabled={resolvingLocation}
                >
                  <span><strong>{place.name}</strong><small>{[place.adminName1, place.countryName].filter(Boolean).join(", ")}</small></span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          )}
          {resolvingLocation && <p className="prayer-status" role="status">{copy.resolving}</p>}

          <details className="prayer-manual-details" open={manualOpen} onToggle={(event) => setManualOpen(event.currentTarget.open)}>
            <summary>{copy.manual}</summary>
            <form className="prayer-manual-form" onSubmit={handleManualLocation}>
              <label>
                {copy.placeName}
                <input
                  required
                  value={draft.label}
                  maxLength={80}
                  onChange={(event) => setDraft((current) => ({ ...current, label: event.target.value }))}
                  placeholder={copy.placeNamePlaceholder}
                />
              </label>
              <div className="prayer-coordinate-grid">
                <label>
                  {copy.latitude}
                  <input
                    required
                    inputMode="decimal"
                    value={draft.latitude}
                    onChange={(event) => setDraft((current) => ({ ...current, latitude: event.target.value }))}
                    placeholder="21.3891"
                  />
                </label>
                <label>
                  {copy.longitude}
                  <input
                    required
                    inputMode="decimal"
                    value={draft.longitude}
                    onChange={(event) => setDraft((current) => ({ ...current, longitude: event.target.value }))}
                    placeholder="39.8579"
                  />
                </label>
              </div>
              <label>
                {copy.timeZone}
                <input
                  required
                  list="prayer-time-zone-options"
                  value={draft.timeZone}
                  onChange={(event) => setDraft((current) => ({ ...current, timeZone: event.target.value }))}
                  placeholder="Europe/Amsterdam"
                />
                <datalist id="prayer-time-zone-options">
                  {TIME_ZONE_OPTIONS.map((timeZone) => <option value={timeZone} key={timeZone} />)}
                </datalist>
              </label>
              <p className="prayer-help">{copy.timeZoneHint}</p>
              <button className="prayer-primary-button" type="submit">{copy.saveLocation}</button>
            </form>
          </details>

          {locationError && <p className="prayer-error" role="alert">{locationError}</p>}
          {locationMessage && <p className="prayer-status" role="status">{locationMessage}</p>}
          <p className="prayer-privacy-note">{copy.locationPrivacy}</p>
        </section>

        <section className="prayer-card" aria-labelledby="prayer-settings-heading">
          <h2 id="prayer-settings-heading">{copy.settings}</h2>
          <div className="prayer-settings-grid">
            <label>
              {copy.method}
              <select value={methodId} onChange={(event) => setMethodId(event.target.value as PrayerCalculationMethodId | "")}>
                <option value="">{copy.methodPlaceholder}</option>
                {METHOD_OPTIONS.map((option) => (
                  <option value={option.value} key={option.value}>{isRussian ? option.labelRu : option.labelEn}</option>
                ))}
              </select>
            </label>
            <label>
              {copy.madhab}
              <select value={asrMadhab} onChange={(event) => setAsrMadhab(event.target.value as AsrMadhab | "")}>
                <option value="">{copy.madhabPlaceholder}</option>
                <option value="hanafi">{copy.hanafi}</option>
                <option value="shafi">{copy.shafi}</option>
              </select>
            </label>
            <label className="prayer-settings-wide">
              {copy.highLatitude}
              <select
                value={highLatitudeRule}
                onChange={(event) => setHighLatitudeRule(event.target.value as HighLatitudeRuleId | "")}
              >
                <option value="">{copy.highLatitudePlaceholder}</option>
                <option value="middle-of-the-night">{copy.middleNight}</option>
                <option value="seventh-of-the-night">{copy.seventhNight}</option>
                <option value="twilight-angle">{copy.twilightAngle}</option>
              </select>
            </label>
          </div>
          <p className="prayer-help">{copy.settingsNote}</p>
        </section>

        <section className="prayer-card prayer-timetable-card" aria-labelledby="prayer-timetable-heading">
          <div className="prayer-card-heading">
            <h2 id="prayer-timetable-heading">{copy.timetable}</h2>
            {localDateLabel && <span className="prayer-date">{localDateLabel}</span>}
          </div>

          {!location ? (
            <p className="prayer-empty">{copy.locationMissing}</p>
          ) : !methodId || !asrMadhab || !highLatitudeRule ? (
            <p className="prayer-empty">{copy.emptySettings}</p>
          ) : result?.status === "unavailable" ? (
            <div className="prayer-unavailable" role="status">
              <strong>{copy.calculationUnavailable}</strong>
              <p>{getFailureText(result.reason, isRussian)}</p>
            </div>
          ) : result?.status === "success" ? (
            <div className="prayer-time-list">
              {prayers.map((prayer) => {
                const time = result.times.find((item) => item.prayer === prayer.id);
                const isNext = nextPrayer === prayer.id;
                return (
                  <div className={`prayer-time-row${isNext ? " is-next" : ""}`} key={prayer.id}>
                    <span>{prayer.label}</span>
                    <time dateTime={time ? new Date(time.timestamp).toISOString() : undefined}>
                      {time ? formatTime(time.timestamp) : "—"}
                    </time>
                  </div>
                );
              })}
            </div>
          ) : null}
          <p className="prayer-disclaimer">{copy.calculationNote}</p>
        </section>

        <footer className="prayer-footer">
          <span>
            <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">{copy.source}</a>
            {" · "}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
          </span>
          <span>ALIFLY · {isRussian ? "Бесплатно · Без рекламы" : "Free · No ads"}</span>
        </footer>
      </div>
    </main>
  );
}
