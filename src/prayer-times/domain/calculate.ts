import {
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
} from "adhan";
import { PRAYER_ORDER } from "./types";
import type {
  GregorianDate,
  HighLatitudeRuleId,
  PrayerCalculationRequest,
  PrayerCalculationResult,
} from "./types";
import { PRAYER_METHOD_FACTORIES } from "./methods";
import {
  getLocalNoonInstant,
  getTimeZoneOffsetHours,
  isValidPrayerCoordinates,
  isValidIanaTimeZone,
  parseGregorianDate,
} from "./validation";

type AdhanHighLatitudeRule =
  | typeof HighLatitudeRule.MiddleOfTheNight
  | typeof HighLatitudeRule.SeventhOfTheNight
  | typeof HighLatitudeRule.TwilightAngle;

const HIGH_LATITUDE_RULES: Record<HighLatitudeRuleId, AdhanHighLatitudeRule> = {
  "middle-of-the-night": HighLatitudeRule.MiddleOfTheNight,
  "seventh-of-the-night": HighLatitudeRule.SeventhOfTheNight,
  "twilight-angle": HighLatitudeRule.TwilightAngle,
};

/**
 * Adhan JS reads the Gregorian date from Date's local calendar fields.
 * Construct a local-noon date carrying the requested calendar components;
 * its absolute instant is not used as the display time zone.
 */
function createLibraryCalendarDate(value: GregorianDate): Date | null {
  const date = new Date(0);
  date.setFullYear(value.year, value.month - 1, value.day);
  date.setHours(12, 0, 0, 0);

  if (
    date.getFullYear() !== value.year ||
    date.getMonth() !== value.month - 1 ||
    date.getDate() !== value.day
  ) {
    return null;
  }

  return date;
}

export function calculatePrayerTimes(
  request: PrayerCalculationRequest,
): PrayerCalculationResult {
  const { location, localDate, settings } = request;

  if (
    !isValidPrayerCoordinates(location.latitude, location.longitude) ||
    typeof location.label !== "string" ||
    !location.label.trim() ||
    !isValidIanaTimeZone(location.timeZone)
  ) {
    return { status: "unavailable", reason: "invalid-location" };
  }

  const parsedDate = parseGregorianDate(
    `${String(localDate.year).padStart(4, "0")}-${String(localDate.month).padStart(2, "0")}-${String(localDate.day).padStart(2, "0")}`,
  );
  if (!parsedDate) {
    return { status: "unavailable", reason: "invalid-date" };
  }

  if (!Object.prototype.hasOwnProperty.call(PRAYER_METHOD_FACTORIES, settings.methodId)) {
    return { status: "unavailable", reason: "unsupported-method" };
  }
  const methodFactory = PRAYER_METHOD_FACTORIES[settings.methodId];

  if (!Object.prototype.hasOwnProperty.call(HIGH_LATITUDE_RULES, settings.highLatitudeRule)) {
    return { status: "unavailable", reason: "unsupported-high-latitude-rule" };
  }
  const highLatitudeRule = HIGH_LATITUDE_RULES[settings.highLatitudeRule];

  const localNoon = getLocalNoonInstant(parsedDate, location.timeZone);
  if (!localNoon) {
    return { status: "unavailable", reason: "invalid-date" };
  }

  const utcOffset = getTimeZoneOffsetHours(location.timeZone, localNoon);
  if (utcOffset === null || utcOffset < -12 || utcOffset > 14) {
    return { status: "unavailable", reason: "invalid-time-zone-offset" };
  }

  const dateForLibrary = createLibraryCalendarDate(parsedDate);
  if (!dateForLibrary) {
    return { status: "unavailable", reason: "invalid-date" };
  }

  if (settings.asrMadhab !== "hanafi" && settings.asrMadhab !== "shafi") {
    return { status: "unavailable", reason: "unsupported-asr-madhab" };
  }

  const parameters = methodFactory();
  parameters.madhab = settings.asrMadhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  parameters.highLatitudeRule = highLatitudeRule;
  // Do not silently substitute another latitude or calendar day in polar regions.
  // A later UI may offer a clearly-labelled alternative after fiqh review.
  parameters.polarCircleResolution = PolarCircleResolution.Unresolved;

  const prayerTimes = new PrayerTimes(
    new Coordinates(location.latitude, location.longitude, utcOffset),
    dateForLibrary,
    parameters,
  );

  if (!prayerTimes.isValid) {
    return { status: "unavailable", reason: "unavailable-for-date" };
  }

  const values = {
    fajr: prayerTimes.fajr,
    dhuhr: prayerTimes.dhuhr,
    asr: prayerTimes.asr,
    maghrib: prayerTimes.maghrib,
    isha: prayerTimes.isha,
  };

  const times = PRAYER_ORDER.map((prayer) => ({
    prayer,
    timestamp: values[prayer].getTime(),
  }));

  if (
    times.some(({ timestamp }) => !Number.isFinite(timestamp)) ||
    times.some((time, index) => index > 0 && time.timestamp <= times[index - 1].timestamp)
  ) {
    return { status: "unavailable", reason: "unavailable-for-date" };
  }

  return {
    status: "success",
    locationLabel: location.label,
    localDate: parsedDate,
    settings: { ...settings },
    times,
  };
}
