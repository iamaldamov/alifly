import type { GregorianDate, PrayerLocation } from "./types";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

function utcTimestamp(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  const value = new Date(0);
  value.setUTCFullYear(year, month - 1, day);
  value.setUTCHours(hour, minute, second, 0);
  return value.getTime();
}

export type PrayerLocationValidationError =
  | "empty-label"
  | "invalid-latitude"
  | "invalid-longitude"
  | "invalid-time-zone";

export function isValidPrayerCoordinates(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function isValidIanaTimeZone(timeZone: string): boolean {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;

  try {
    new Intl.DateTimeFormat("en", { timeZone }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function validatePrayerLocation(
  location: PrayerLocation,
): PrayerLocationValidationError | null {
  if (typeof location.label !== "string" || !location.label.trim()) return "empty-label";
  if (!Number.isFinite(location.latitude) || location.latitude < -90 || location.latitude > 90) {
    return "invalid-latitude";
  }
  if (!Number.isFinite(location.longitude) || location.longitude < -180 || location.longitude > 180) {
    return "invalid-longitude";
  }
  if (!isValidIanaTimeZone(location.timeZone)) return "invalid-time-zone";
  return null;
}

/** Strictly parses a Gregorian YYYY-MM-DD date without normalizing impossible dates. */
export function parseGregorianDate(value: string): GregorianDate | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12 || day < 1) return null;

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1];

  if (day > daysInMonth) return null;
  return { year, month, day };
}

function getZonedParts(
  instant: Date,
  timeZone: string,
  includeTime: boolean,
): Record<string, number> | null {
  if (!Number.isFinite(instant.getTime()) || !isValidIanaTimeZone(timeZone)) return null;

  try {
    const formatter = new Intl.DateTimeFormat("en", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      ...(includeTime
        ? { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" as const }
        : {}),
    });

    const values: Record<string, number> = {};
    for (const part of formatter.formatToParts(instant)) {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    }
    return values;
  } catch {
    return null;
  }
}

/** Returns the calendar date at a given instant in the selected location's time zone. */
export function getGregorianDateAtLocation(
  instant: Date,
  timeZone: string,
): GregorianDate | null {
  const parts = getZonedParts(instant, timeZone, false);
  if (!parts) return null;
  return { year: parts.year, month: parts.month, day: parts.day };
}

/** Returns the UTC offset at an exact instant, including fractional-hour offsets. */
export function getTimeZoneOffsetHours(timeZone: string, instant: Date): number | null {
  const parts = getZonedParts(instant, timeZone, true);
  if (
    !parts ||
    !Number.isInteger(parts.year) ||
    !Number.isInteger(parts.month) ||
    !Number.isInteger(parts.day) ||
    !Number.isInteger(parts.hour) ||
    !Number.isInteger(parts.minute) ||
    !Number.isInteger(parts.second)
  ) {
    return null;
  }

  const localClockAsUtc = utcTimestamp(
    parts.year,
    parts.month,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const instantRoundedToSecond = Math.floor(instant.getTime() / 1000) * 1000;
  return (localClockAsUtc - instantRoundedToSecond) / MILLISECONDS_PER_HOUR;
}

/**
 * Resolves 12:00 in a location's time zone to an absolute instant.
 * Returns null for invalid or skipped local calendar dates.
 */
export function getLocalNoonInstant(
  localDate: GregorianDate,
  timeZone: string,
): Date | null {
  const normalizedDate = parseGregorianDate(
    `${String(localDate.year).padStart(4, "0")}-${String(localDate.month).padStart(2, "0")}-${String(localDate.day).padStart(2, "0")}`,
  );
  if (!normalizedDate || !isValidIanaTimeZone(timeZone)) return null;

  const localNoonAsUtc = utcTimestamp(
    normalizedDate.year,
    normalizedDate.month,
    normalizedDate.day,
    12,
  );

  let instantMs = localNoonAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offsetHours = getTimeZoneOffsetHours(timeZone, new Date(instantMs));
    if (offsetHours === null) return null;

    const nextInstantMs = localNoonAsUtc - offsetHours * MILLISECONDS_PER_HOUR;
    if (nextInstantMs === instantMs) break;
    instantMs = nextInstantMs;
  }

  const resolved = new Date(instantMs);
  const parts = getZonedParts(resolved, timeZone, true);
  if (
    !parts ||
    parts.year !== normalizedDate.year ||
    parts.month !== normalizedDate.month ||
    parts.day !== normalizedDate.day ||
    parts.hour !== 12 ||
    parts.minute !== 0
  ) {
    return null;
  }

  return resolved;
}

/** Formats an instant in the requested location, never in the device's implicit time zone. */
export function formatPrayerTime(
  instant: Date,
  timeZone: string,
  locale: string,
): string | null {
  if (!Number.isFinite(instant.getTime()) || !isValidIanaTimeZone(timeZone)) return null;

  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
    }).format(instant);
  } catch {
    return null;
  }
}
