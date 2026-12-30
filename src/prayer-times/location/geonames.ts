import { isValidIanaTimeZone } from "../domain/validation";
import type { PrayerLocation } from "../domain/types";

export interface GeoNamesPlace {
  geonameId: number;
  name: string;
  countryName: string;
  adminName1?: string;
  latitude: number;
  longitude: number;
}

interface GeoNamesSearchResponse {
  geonames?: Array<{
    geonameId?: number;
    name?: string;
    countryName?: string;
    adminName1?: string;
    lat?: string | number;
    lng?: string | number;
  }>;
  status?: { message?: string; value?: number };
}

interface GeoNamesTimeZoneResponse {
  timezoneId?: string;
  status?: { message?: string; value?: number };
}

function getServiceError(status?: { message?: string; value?: number }): Error | null {
  if (!status) return null;
  return new Error(status.message || `GeoNames error ${status.value ?? "unknown"}`);
}

/**
 * Search is explicitly user-triggered (not autocomplete). GeoNames requires
 * an account username and attributes its location data under CC BY.
 */
export async function searchGeoNamesPlaces(
  query: string,
  username: string,
  language: "ru" | "en",
): Promise<GeoNamesPlace[]> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) throw new Error("query-too-short");
  if (cleanQuery.length > 80) throw new Error("query-too-long");
  if (!username.trim()) throw new Error("geonames-not-configured");

  const params = new URLSearchParams({
    q: cleanQuery,
    maxRows: "8",
    featureClass: "P",
    style: "FULL",
    lang: language,
    isNameRequired: "true",
    username: username.trim(),
  });

  const response = await fetch(`https://secure.geonames.org/searchJSON?${params.toString()}`);
  if (!response.ok) throw new Error("geonames-request-failed");

  const payload = (await response.json()) as GeoNamesSearchResponse;
  const serviceError = getServiceError(payload.status);
  if (serviceError) throw serviceError;

  return (payload.geonames ?? []).flatMap((item) => {
    const latitude = Number(item.lat);
    const longitude = Number(item.lng);
    if (
      !Number.isInteger(item.geonameId) ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      typeof item.countryName !== "string" ||
      !item.countryName.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return [];
    }

    return [{
      geonameId: item.geonameId as number,
      name: item.name.trim(),
      countryName: item.countryName.trim(),
      ...(typeof item.adminName1 === "string" && item.adminName1.trim()
        ? { adminName1: item.adminName1.trim() }
        : {}),
      latitude,
      longitude,
    }];
  });
}

export async function getGeoNamesTimeZone(
  latitude: number,
  longitude: number,
  username: string,
): Promise<string> {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("invalid-coordinates");
  }
  if (!username.trim()) throw new Error("geonames-not-configured");

  const params = new URLSearchParams({
    lat: String(latitude),
    lng: String(longitude),
    username: username.trim(),
  });
  const response = await fetch(`https://secure.geonames.org/timezoneJSON?${params.toString()}`);
  if (!response.ok) throw new Error("geonames-request-failed");

  const payload = (await response.json()) as GeoNamesTimeZoneResponse;
  const serviceError = getServiceError(payload.status);
  if (serviceError) throw serviceError;

  if (typeof payload.timezoneId !== "string" || !isValidIanaTimeZone(payload.timezoneId)) {
    throw new Error("timezone-not-found");
  }
  return payload.timezoneId;
}

export async function resolveGeoNamesLocation(
  place: GeoNamesPlace,
  username: string,
): Promise<PrayerLocation> {
  const timeZone = await getGeoNamesTimeZone(place.latitude, place.longitude, username);
  return {
    label: [place.name, place.adminName1, place.countryName].filter(Boolean).join(", "),
    latitude: place.latitude,
    longitude: place.longitude,
    timeZone,
  };
}
