export const PRAYER_ORDER = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export type PrayerName = (typeof PRAYER_ORDER)[number];
export type AsrMadhab = "hanafi" | "shafi";

export interface GregorianDate {
  year: number;
  month: number;
  day: number;
}

export interface PrayerLocation {
  /** Human-readable place name; coordinates and time zone remain the source of calculation. */
  label: string;
  latitude: number;
  longitude: number;
  /** IANA identifier, for example "Europe/Vienna" or "Asia/Almaty". */
  timeZone: string;
}

export interface PrayerCalculationSettings {
  /** Explicit library method identifier; no silent country-wide default. */
  methodId: string;
  asrMadhab: AsrMadhab;
}

export interface PrayerCalculationRequest {
  location: PrayerLocation;
  localDate: GregorianDate;
  settings: PrayerCalculationSettings;
}

export interface PrayerTimeInstant {
  prayer: PrayerName;
  /** Absolute instant in milliseconds since Unix epoch. */
  timestamp: number;
}
