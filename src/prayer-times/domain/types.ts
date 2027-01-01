export const PRAYER_ORDER = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export type PrayerName = (typeof PRAYER_ORDER)[number];
export type AsrMadhab = "hanafi" | "shafi";
export type PrayerCalculationMethodId =
  | "muslim-world-league"
  | "egyptian"
  | "karachi"
  | "umm-al-qura"
  | "dubai"
  | "moonsighting-committee"
  | "north-america"
  | "kuwait"
  | "qatar"
  | "singapore"
  | "tehran"
  | "turkey";
export type HighLatitudeRuleId =
  | "middle-of-the-night"
  | "seventh-of-the-night"
  | "twilight-angle";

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
  methodId: PrayerCalculationMethodId;
  asrMadhab: AsrMadhab;
  /** Explicit high-latitude convention; no silent fallback. */
  highLatitudeRule: HighLatitudeRuleId;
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

export type PrayerCalculationFailure =
  | "invalid-location"
  | "invalid-date"
  | "invalid-time-zone-offset"
  | "unsupported-method"
  | "unsupported-high-latitude-rule"
  | "unsupported-asr-madhab"
  | "unavailable-for-date";

export type PrayerCalculationResult =
  | {
      status: "success";
      locationLabel: string;
      localDate: GregorianDate;
      settings: PrayerCalculationSettings;
      times: readonly PrayerTimeInstant[];
    }
  | {
      status: "unavailable";
      reason: PrayerCalculationFailure;
    };
