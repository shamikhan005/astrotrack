import type { Timing } from "./model";
export const calendarSources: Record<number, string> = {
  2026: "https://www.imo.net/files/meteor-shower/cal2026.pdf",
  2027: "https://www.imo.net/files/data/calendar/cal2027.pdf",
};
export interface Shower {
  name: string;
  start: string;
  end: string;
  peak: Timing;
  ra: number;
  dec: number;
  raDrift: number;
  decDrift: number;
  year: number;
}
const at = (at: string): Timing => ({ kind: "instant", at: at + "Z" });
const range = (start: string, end: string): Timing => ({
  kind: "range",
  start: start + "Z",
  end: end + "Z",
});
// Annual IMO calendars, tables 5–6 and the shower-specific maximum notes.
// Radiant drift is a local linear approximation in degrees per day.
function annual(
  year: number,
  quadrant: Timing,
  perseid: Timing,
  geminid: Timing,
  orionDay: string,
): Shower[] {
  return [
    {
      year,
      name: "Quadrantids",
      start: year - 1 + "-12-28",
      end: year + "-01-12",
      peak: quadrant,
      ra: 230,
      dec: 49,
      raDrift: 0.8,
      decDrift: -0.2,
    },
    {
      year,
      name: "Perseids",
      start: year + "-07-17",
      end: year + "-08-24",
      peak: perseid,
      ra: 48,
      dec: 58,
      raDrift: 1.4,
      decDrift: 0.22,
    },
    {
      year,
      name: "Orionids",
      start: year + "-10-02",
      end: year + "-11-07",
      peak: { kind: "date", date: orionDay },
      ra: 95,
      dec: 16,
      raDrift: 1,
      decDrift: 0.1,
    },
    {
      year,
      name: "Geminids",
      start: year + "-12-04",
      end: year + "-12-20",
      peak: geminid,
      ra: 112,
      dec: 33,
      raDrift: 1,
      decDrift: -0.05,
    },
  ];
}
export const showers = [
  ...annual(
    2026,
    at("2026-01-03T21:00"),
    range("2026-08-13T02:00", "2026-08-13T04:00"),
    at("2026-12-14T14:00"),
    "2026-10-21",
  ),
  ...annual(
    2027,
    at("2027-01-04T03:25"),
    range("2027-08-13T08:00", "2027-08-13T10:00"),
    at("2027-12-14T20:00"),
    "2027-10-22",
  ),
];
