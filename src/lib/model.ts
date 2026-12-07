export type Site = {
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
};
export type Timing =
  | { kind: "instant"; at: string }
  | { kind: "date"; date: string }
  | { kind: "range"; start: string; end: string };
export type Window = {
  start: string;
  end: string;
  best: string;
  altitude: number;
  azimuth: number;
};
export type Observation = {
  id: string;
  title: string;
  category: "Moon" | "Planet" | "Meteor shower" | "Lunar phase";
  timing: Timing;
  window?: Window;
  source: string;
  sourceUrl: string;
  guide: string;
  equipment: string;
  activity?: string;
  approximate?: boolean;
};
export type Forecast = {
  fetchedAt: string;
  hours: { time: number; cover: number }[];
};
export function timingStart(timing: Timing) {
  return timing.kind === "date"
    ? timing.date
    : timing.kind === "instant"
      ? timing.at
      : timing.start;
}
export function compass(degrees: number) {
  return [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ][Math.round(degrees / 22.5) % 16];
}
export function formatTime(
  value: string | number,
  timezone: string,
  options: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" },
) {
  return new Intl.DateTimeFormat("en", {
    ...options,
    timeZone: timezone,
  }).format(new Date(value));
}
