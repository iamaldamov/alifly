import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getGeoNamesTimeZone,
  resolveGeoNamesLocation,
  searchGeoNamesPlaces,
} from "./geonames";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GeoNames location search", () => {
  it("normalizes valid populated-place results and rejects malformed rows", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        geonames: [
          {
            geonameId: 123,
            name: "Vienna",
            countryName: "Austria",
            adminName1: "Vienna",
            lat: "48.2082",
            lng: "16.3738",
          },
          { geonameId: 124, name: "Broken", countryName: "Nowhere", lat: "91", lng: "0" },
          { name: "Missing ID", countryName: "Nowhere", lat: "0", lng: "0" },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchGeoNamesPlaces("Vienna", "test-user", "en");

    expect(results).toEqual([{
      geonameId: 123,
      name: "Vienna",
      countryName: "Austria",
      adminName1: "Vienna",
      latitude: 48.2082,
      longitude: 16.3738,
    }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("q=Vienna");
    expect(String(fetchMock.mock.calls[0][0])).toContain("username=test-user");
    expect(String(fetchMock.mock.calls[0][0])).toContain("style=FULL");
    expect(String(fetchMock.mock.calls[0][0])).toContain("isNameRequired=true");
  });

  it("does not make a network request for invalid queries or missing configuration", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(searchGeoNamesPlaces("A", "test-user", "en")).rejects.toThrow("query-too-short");
    await expect(searchGeoNamesPlaces("Paris", "", "en")).rejects.toThrow("geonames-not-configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports provider errors without treating them as empty search results", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: { value: 10, message: "user does not exist" } }),
    }));

    await expect(searchGeoNamesPlaces("Paris", "bad-user", "en")).rejects.toThrow("user does not exist");
  });

  it("validates the IANA time zone returned for selected coordinates", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ timezoneId: "Europe/Vienna" }),
    }));

    expect(await getGeoNamesTimeZone(48.2082, 16.3738, "test-user")).toBe("Europe/Vienna");
    await expect(getGeoNamesTimeZone(91, 0, "test-user")).rejects.toThrow("invalid-coordinates");
  });

  it("builds a selected place only after a valid time zone is resolved", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ timezoneId: "Asia/Riyadh" }),
    }));

    const location = await resolveGeoNamesLocation({
      geonameId: 1,
      name: "Makkah",
      countryName: "Saudi Arabia",
      latitude: 21.3891,
      longitude: 39.8579,
    }, "test-user");

    expect(location).toEqual({
      label: "Makkah, Saudi Arabia",
      latitude: 21.3891,
      longitude: 39.8579,
      timeZone: "Asia/Riyadh",
    });
  });
});
