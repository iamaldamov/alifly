import { describe, expect, it } from "vitest";
import {
  formatPrayerTime,
  getGregorianDateAtLocation,
  getLocalNoonInstant,
  getTimeZoneOffsetHours,
  isValidIanaTimeZone,
  isValidPrayerCoordinates,
  parseGregorianDate,
  validatePrayerLocation,
} from "./validation";

describe("prayer location validation", () => {
  it("accepts valid coordinates, including the geographic boundaries", () => {
    expect(isValidPrayerCoordinates(0, 0)).toBe(true);
    expect(isValidPrayerCoordinates(90, 180)).toBe(true);
    expect(isValidPrayerCoordinates(-90, -180)).toBe(true);
  });

  it("rejects out-of-range and non-finite coordinates", () => {
    expect(isValidPrayerCoordinates(90.01, 0)).toBe(false);
    expect(isValidPrayerCoordinates(0, -180.01)).toBe(false);
    expect(isValidPrayerCoordinates(Number.NaN, 0)).toBe(false);
    expect(isValidPrayerCoordinates(0, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it("validates IANA time-zone identifiers", () => {
    expect(isValidIanaTimeZone("Europe/Vienna")).toBe(true);
    expect(isValidIanaTimeZone("Asia/Kathmandu")).toBe(true);
    expect(isValidIanaTimeZone("")).toBe(false);
    expect(isValidIanaTimeZone("Not/A_Time_Zone")).toBe(false);
  });

  it("reports the first location input error without silently repairing it", () => {
    expect(validatePrayerLocation({
      label: " ",
      latitude: 0,
      longitude: 0,
      timeZone: "UTC",
    })).toBe("empty-label");

    expect(validatePrayerLocation({
      label: "Somewhere",
      latitude: 91,
      longitude: 0,
      timeZone: "UTC",
    })).toBe("invalid-latitude");

    expect(validatePrayerLocation({
      label: "Somewhere",
      latitude: 0,
      longitude: 181,
      timeZone: "UTC",
    })).toBe("invalid-longitude");

    expect(validatePrayerLocation({
      label: "Somewhere",
      latitude: 0,
      longitude: 0,
      timeZone: "Mars/Olympus",
    })).toBe("invalid-time-zone");
  });

  it("accepts a complete valid location", () => {
    expect(validatePrayerLocation({
      label: "Vienna",
      latitude: 48.2082,
      longitude: 16.3738,
      timeZone: "Europe/Vienna",
    })).toBeNull();
  });

  it("rejects malformed runtime location values without throwing", () => {
    expect(validatePrayerLocation({
      label: 7 as unknown as string,
      latitude: 48.2082,
      longitude: 16.3738,
      timeZone: "Europe/Vienna",
    })).toBe("empty-label");
    expect(isValidIanaTimeZone(7 as unknown as string)).toBe(false);
  });
});

describe("Gregorian local dates", () => {
  it("parses valid Gregorian dates and leap days", () => {
    expect(parseGregorianDate("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseGregorianDate("2026-12-30")).toEqual({ year: 2026, month: 12, day: 30 });
  });

  it("rejects impossible dates and non-ISO formats", () => {
    expect(parseGregorianDate("2025-02-29")).toBeNull();
    expect(parseGregorianDate("2026-04-31")).toBeNull();
    expect(parseGregorianDate("2026-13-01")).toBeNull();
    expect(parseGregorianDate("30.12.2026")).toBeNull();
    expect(parseGregorianDate("0000-01-01")).toBeNull();
  });

  it("uses the selected location's date rather than the device UTC date", () => {
    const instant = new Date("2026-01-01T00:30:00.000Z");
    expect(getGregorianDateAtLocation(instant, "America/Los_Angeles")).toEqual({
      year: 2025,
      month: 12,
      day: 31,
    });
  });
});

describe("time-zone offsets and local noon", () => {
  it("accounts for daylight-saving changes", () => {
    expect(getTimeZoneOffsetHours("Europe/Vienna", new Date("2026-01-15T12:00:00Z"))).toBe(1);
    expect(getTimeZoneOffsetHours("Europe/Vienna", new Date("2026-07-15T12:00:00Z"))).toBe(2);
  });

  it("preserves fractional UTC offsets", () => {
    expect(getTimeZoneOffsetHours("Asia/Kathmandu", new Date("2026-01-15T12:00:00Z"))).toBe(5.75);
    expect(getTimeZoneOffsetHours("Pacific/Chatham", new Date("2026-07-15T12:00:00Z"))).toBe(12.75);
  });

  it("resolves local noon without relying on the device time zone", () => {
    expect(getLocalNoonInstant({ year: 2026, month: 1, day: 15 }, "Europe/Vienna")?.toISOString())
      .toBe("2026-01-15T11:00:00.000Z");
    expect(getLocalNoonInstant({ year: 2026, month: 7, day: 15 }, "Europe/Vienna")?.toISOString())
      .toBe("2026-07-15T10:00:00.000Z");
    expect(getLocalNoonInstant({ year: 2026, month: 1, day: 15 }, "Asia/Kathmandu")?.toISOString())
      .toBe("2026-01-15T06:15:00.000Z");
  });

  it("does not invent a local noon for a skipped calendar date", () => {
    expect(getLocalNoonInstant({ year: 2011, month: 12, day: 30 }, "Pacific/Apia")).toBeNull();
  });

  it("does not reinterpret Gregorian years below 100 as 1900-based years", () => {
    expect(getLocalNoonInstant({ year: 99, month: 1, day: 2 }, "UTC")?.toISOString())
      .toBe("0099-01-02T12:00:00.000Z");
  });

  it("formats a prayer time in the selected location's time zone", () => {
    const instant = new Date("2026-07-15T10:00:00.000Z");
    expect(formatPrayerTime(instant, "Europe/Vienna", "en-GB")).toBe("12:00");
    expect(formatPrayerTime(instant, "Asia/Kathmandu", "en-GB")).toBe("15:45");
  });

  it("returns null for invalid instants and invalid time zones", () => {
    expect(formatPrayerTime(new Date(Number.NaN), "UTC", "en-GB")).toBeNull();
    expect(formatPrayerTime(new Date(), "Nope/Zone", "en-GB")).toBeNull();
  });
});
