import lookup from "tz-lookup";
import type { Site } from "./model";

export const storageKey = "astrotrack-location-preferences";
// Real observatories/cities also serve as offline search results.
export const cities: Site[] = [
  {
    name: "Greenwich",
    country: "United Kingdom",
    latitude: 51.4779,
    longitude: 0,
    timezone: "Europe/London",
  },
  {
    name: "New Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
  },
  {
    name: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
    timezone: "America/New_York",
  },
  {
    name: "Sydney",
    country: "Australia",
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: "Australia/Sydney",
  },
  {
    name: "Cape Town",
    country: "South Africa",
    latitude: -33.9249,
    longitude: 18.4241,
    timezone: "Africa/Johannesburg",
  },
  {
    name: "Tromsø",
    country: "Norway",
    latitude: 69.6492,
    longitude: 18.9553,
    timezone: "Europe/Oslo",
  },
];
export function validCoords(lat: unknown, lon: unknown) {
  return (
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    typeof lon === "number" &&
    Number.isFinite(lon) &&
    Math.abs(lon) <= 180
  );
}
export function readSite(value: unknown, trustZone = true): Site | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Partial<Site> & { city?: string };
  if (!validCoords(p.latitude, p.longitude)) return null;
  const latitude = p.latitude!,
    longitude = p.longitude!;
  let timezone = trustZone && typeof p.timezone === "string" ? p.timezone : "";
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch {
    timezone = lookup(latitude, longitude);
  }
  const label = [p.city, p.name].find(
    (x) => typeof x === "string" && x && x !== "Default",
  );
  return {
    latitude,
    longitude,
    timezone,
    name: label || latitude.toFixed(2) + "°, " + longitude.toFixed(2) + "°",
    country: typeof p.country === "string" ? p.country : undefined,
  };
}
export function restore(raw: string | null): {
  current: Site | null;
  saved: Site[];
} {
  try {
    const p = JSON.parse(raw || "{}");
    const modern = p.version === 1;
    return {
      current: readSite(p.currentLocation, modern),
      saved: Array.isArray(p.savedLocations)
        ? p.savedLocations
            .map((v: unknown) => readSite(v, modern))
            .filter(Boolean)
        : [],
    };
  } catch {
    return { current: null, saved: [] };
  }
}
export const siteKey = (s: Site) => s.latitude + "," + s.longitude;
