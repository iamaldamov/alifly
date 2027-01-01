import { describe, expect, it } from "vitest";
import { calculatePrayerTimes } from "./calculate";
import type { PrayerCalculationRequest, PrayerCalculationSettings } from "./types";

const makkah = {
  label: "Makkah",
  latitude: 21.3891,
  longitude: 39.8579,
  timeZone: "Asia/Riyadh",
};

const baseSettings: PrayerCalculationSettings = {
  methodId: "umm-al-qura",
  asrMadhab: "shafi",
  highLatitudeRule: "middle-of-the-night",
};

function request(
  overrides: Partial<PrayerCalculationRequest> = {},
): PrayerCalculationRequest {
  return {
    location: makkah,
    localDate: { year: 2026, month: 3, day: 20 },
    settings: baseSettings,
    ...overrides,
  };
}

describe("calculatePrayerTimes", () => {
  it("calculates five finite, chronological prayer instants for a valid location", () => {
    const result = calculatePrayerTimes(request());

    expect(result.status).toBe("success");
    if (result.status !== "success") return;

    expect(result.times.map(({ prayer }) => prayer)).toEqual([
      "fajr",
      "dhuhr",
      "asr",
      "maghrib",
      "isha",
    ]);
    expect(result.times.every(({ timestamp }) => Number.isFinite(timestamp))).toBe(true);
    for (let index = 1; index < result.times.length; index += 1) {
      expect(result.times[index].timestamp).toBeGreaterThan(result.times[index - 1].timestamp);
    }
    expect(result.localDate).toEqual({ year: 2026, month: 3, day: 20 });
    expect(result.locationLabel).toBe("Makkah");
  });

  it("changes Asr according to the explicitly selected madhab", () => {
    const standard = calculatePrayerTimes(request());
    const hanafi = calculatePrayerTimes(request({
      settings: { ...baseSettings, asrMadhab: "hanafi" },
    }));

    expect(standard.status).toBe("success");
    expect(hanafi.status).toBe("success");
    if (standard.status !== "success" || hanafi.status !== "success") return;

    const standardAsr = standard.times.find(({ prayer }) => prayer === "asr");
    const hanafiAsr = hanafi.times.find(({ prayer }) => prayer === "asr");
    expect(standardAsr).toBeDefined();
    expect(hanafiAsr).toBeDefined();
    expect(hanafiAsr!.timestamp).toBeGreaterThan(standardAsr!.timestamp);
  });

  it("does not silently select a calculation method", () => {
    const result = calculatePrayerTimes(request({
      settings: { ...baseSettings, methodId: "unknown" as PrayerCalculationSettings["methodId"] },
    }));
    expect(result).toEqual({ status: "unavailable", reason: "unsupported-method" });
  });

  it("rejects inherited object-property names as unsupported method IDs", () => {
    const result = calculatePrayerTimes(request({
      settings: { ...baseSettings, methodId: "toString" as PrayerCalculationSettings["methodId"] },
    }));
    expect(result).toEqual({ status: "unavailable", reason: "unsupported-method" });
  });

  it("rejects malformed locations and calendar dates", () => {
    const invalidLocation = calculatePrayerTimes(request({
      location: { ...makkah, latitude: 91 },
    }));
    const invalidDate = calculatePrayerTimes(request({
      localDate: { year: 2026, month: 2, day: 30 },
    }));

    expect(invalidLocation).toEqual({ status: "unavailable", reason: "invalid-location" });
    expect(invalidDate).toEqual({ status: "unavailable", reason: "invalid-date" });
  });

  it("rejects unknown calculation options instead of falling back silently", () => {
    const invalidRule = calculatePrayerTimes(request({
      settings: { ...baseSettings, highLatitudeRule: "automatic" as PrayerCalculationSettings["highLatitudeRule"] },
    }));
    const invalidMadhab = calculatePrayerTimes(request({
      settings: { ...baseSettings, asrMadhab: "automatic" as PrayerCalculationSettings["asrMadhab"] },
    }));

    expect(invalidRule).toEqual({
      status: "unavailable",
      reason: "unsupported-high-latitude-rule",
    });
    expect(invalidMadhab).toEqual({
      status: "unavailable",
      reason: "unsupported-asr-madhab",
    });
  });

  it("does not substitute another latitude or date in unresolved polar conditions", () => {
    const result = calculatePrayerTimes(request({
      location: {
        label: "Tromsø",
        latitude: 69.6492,
        longitude: 18.9553,
        timeZone: "Europe/Oslo",
      },
      localDate: { year: 2026, month: 12, day: 21 },
      settings: { ...baseSettings, methodId: "muslim-world-league" },
    }));

    expect(result).toEqual({
      status: "unavailable",
      reason: "unavailable-for-date",
    });
  });

  it("uses the location offset for date-line calculations", () => {
    const result = calculatePrayerTimes(request({
      location: {
        label: "Nuku'alofa",
        latitude: -21.1368,
        longitude: -175.2011,
        timeZone: "Pacific/Tongatapu",
      },
      localDate: { year: 2026, month: 1, day: 15 },
      settings: { ...baseSettings, methodId: "muslim-world-league" },
    }));

    expect(result.status).toBe("success");
  });
});
