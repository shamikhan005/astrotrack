import {
  Body,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  NextMoonQuarter,
  Observer,
  SearchAltitude,
  SearchMoonQuarter,
} from "astronomy-engine";
import { DateTime } from "luxon";
import { calendarSources, showers, type Shower } from "./showers";
import { type Observation, type Site, type Window, timingStart } from "./model";

const day = 86400000,
  minute = 60000;
const source = {
  source: "Astronomy Engine",
  sourceUrl: "https://github.com/cosinekitty/astronomy",
};
const targets = [
  Body.Moon,
  Body.Mercury,
  Body.Venus,
  Body.Mars,
  Body.Jupiter,
  Body.Saturn,
];
const phaseNames = ["New Moon", "First quarter", "Full Moon", "Last quarter"];
const iso = (t: number) => new Date(t).toISOString();
export const observer = (site: Site) =>
  new Observer(site.latitude, site.longitude, 0);
export function position(body: Body, obs: Observer, t: number) {
  const date = new Date(t);
  const eq = Equator(body, date, obs, true, true);
  return Horizon(date, obs, eq.ra, eq.dec);
}
type Bounds = { start: number; end: number };
type Position = (t: number) => { altitude: number; azimuth: number };
export function nightBounds(site: Site, now: number) {
  const local = DateTime.fromMillis(now, { zone: site.timezone });
  let noon = local.set({ hour: 12, minute: 0, second: 0, millisecond: 0 });
  // The previous observing night continues until morning civil twilight.
  if (local.hour < 12 && position(Body.Sun, observer(site), now).altitude <= -6)
    noon = noon.minus({ days: 1 });
  return { start: noon.toMillis(), end: noon.plus({ days: 1 }).toMillis() };
}
// Split at every rise/set threshold, including continuous polar day or night.
function intervals(
  body: Body,
  obs: Observer,
  b: Bounds,
  threshold: number,
  above: boolean,
): Bounds[] {
  const points = [b.start, b.end];
  for (const dir of [-1, 1]) {
    let cursor = b.start;
    while (cursor < b.end) {
      const crossing = SearchAltitude(
        body,
        obs,
        dir,
        new Date(cursor),
        (b.end - cursor) / day,
        threshold,
      );
      if (!crossing) break;
      const t = crossing.date.getTime();
      if (t <= cursor || t >= b.end) break;
      points.push(t);
      cursor = t + 1000;
    }
  }
  points.sort((a, b) => a - b);
  return points.slice(1).flatMap((end, i) => {
    const start = points[i];
    return position(body, obs, (start + end) / 2).altitude >= threshold ===
      above
      ? [{ start, end }]
      : [];
  });
}
function bestWindow(b: Bounds, pos: Position, now: number): Window {
  const start = Math.max(now, b.start);
  let best = start;
  for (let t = start; t < b.end; t += 5 * minute)
    if (pos(t).altitude > pos(best).altitude) best = t;
  if (pos(b.end).altitude > pos(best).altitude) best = b.end;
  const { altitude, azimuth } = pos(best);
  return {
    start: iso(b.start),
    end: iso(b.end),
    best: iso(best),
    altitude,
    azimuth,
  };
}
function lunarContext(obs: Observer, t: number) {
  const percent = Math.round(
    Illumination(Body.Moon, new Date(t)).phase_fraction * 100,
  );
  return position(Body.Moon, obs, t).altitude > 0
    ? "The Moon is above the horizon and " + percent + "% illuminated."
    : "The Moon is below the horizon at the recommended time.";
}
function radiant(shower: Shower, obs: Observer, t: number) {
  const days = (t - Date.parse(timingStart(shower.peak))) / day;
  return Horizon(
    new Date(t),
    obs,
    (shower.ra + days * shower.raDrift) / 15,
    shower.dec + days * shower.decDrift,
  );
}
function showerEvent(s: Shower): Observation {
  return {
    id: s.name.toLowerCase() + "-" + s.year,
    title: s.name,
    category: "Meteor shower",
    timing: s.peak,
    approximate: true,
    source: "International Meteor Organization",
    sourceUrl: calendarSources[s.year],
    activity: s.start + " through " + s.end + " (UTC dates)",
    guide:
      "Find a dark, open sky. The direction marks the radiant. Look broadly across the sky for meteor trails.",
    equipment: "Unaided eyes",
  };
}
// Radiants drift during the activity period. Bracket threshold crossings on a
// one-minute grid, then bisect to one second; keep separate visible segments.
function radiantIntervals(s: Shower, obs: Observer, b: Bounds) {
  let previous = b.start,
    up = radiant(s, obs, previous).altitude >= 10,
    start = previous;
  const result: Bounds[] = [];
  while (previous < b.end) {
    const next = Math.min(previous + minute, b.end);
    const visible = radiant(s, obs, next).altitude >= 10;
    if (visible !== up) {
      let lo = previous,
        hi = next;
      while (hi - lo > 1000) {
        const mid = (lo + hi) / 2;
        if (radiant(s, obs, mid).altitude >= 10 === up) lo = mid;
        else hi = mid;
      }
      if (up) result.push({ start, end: lo });
      else start = hi;
    }
    previous = next;
    up = visible;
  }
  if (up) result.push({ start, end: b.end });
  return result;
}
function moonLabel(t: number) {
  const angle = MoonPhase(new Date(t));
  return [
    "New moon",
    "Waxing crescent",
    "First quarter",
    "Waxing gibbous",
    "Full moon",
    "Waning gibbous",
    "Last quarter",
    "Waning crescent",
  ][Math.round(angle / 45) % 8];
}
function forNight(site: Site, b: Bounds, now: number) {
  const obs = observer(site);
  const dark = intervals(Body.Sun, obs, b, -6, false);
  const events: Observation[] = [];
  for (const night of dark.filter((n) => n.end > now)) {
    for (const body of targets) {
      for (const span of intervals(body, obs, night, 10, true).filter(
        (n) => n.end > now,
      )) {
        const window = bestWindow(span, (t) => position(body, obs, t), now);
        const lunar = body === Body.Moon;
        events.push({
          id: [body, site.latitude, site.longitude, window.start].join("-"),
          title: lunar ? "The Moon" : body,
          category: lunar ? "Moon" : "Planet",
          window,
          timing: { kind: "range", start: window.start, end: window.end },
          ...source,
          equipment: "Unaided eyes",
          guide: lunar
            ? moonLabel(Date.parse(window.best)) +
              " · " +
              Math.round(
                Illumination(Body.Moon, new Date(window.best)).phase_fraction *
                  100,
              ) +
              "% illuminated. Binoculars bring the lunar surface into view."
            : "Look for " +
              body +
              " in the indicated direction. A clear view above the horizon helps distinguish it from nearby stars.",
        });
      }
    }
    for (const s of showers) {
      const span = {
        start: Math.max(night.start, Date.parse(s.start)),
        end: Math.min(night.end, Date.parse(s.end) + day),
      };
      if (span.start >= span.end || span.end <= now) continue;
      for (const w of radiantIntervals(s, obs, span).filter(
        (n) => n.end > now,
      )) {
        const event = showerEvent(s),
          window = bestWindow(w, (t) => radiant(s, obs, t), now);
        events.push({
          ...event,
          id:
            event.id +
            "-" +
            site.latitude +
            "-" +
            site.longitude +
            "-" +
            window.start,
          window,
          guide: event.guide + " " + lunarContext(obs, Date.parse(window.best)),
        });
      }
    }
  }
  events.sort((a, b) => a.window!.start.localeCompare(b.window!.start));
  return { events, dark };
}
export function nightGuide(site: Site, now: number) {
  const b = nightBounds(site, now),
    obs = observer(site);
  const { events, dark } = forNight(site, b, now);
  let next: Observation | undefined;
  if (!events.length) {
    const nextDusk = SearchAltitude(
      Body.Sun,
      obs,
      -1,
      new Date(b.end),
      370,
      -6,
    );
    const candidate =
      position(Body.Sun, obs, b.end).altitude <= -6
        ? b.end
        : nextDusk?.date.getTime();
    if (candidate !== undefined) {
      let noon = DateTime.fromMillis(candidate, { zone: site.timezone }).set({
        hour: 12,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      if (noon.toMillis() > candidate) noon = noon.minus({ days: 1 });
      // High-latitude targets can stay below the threshold for weeks.
      while (noon.toMillis() < b.end + 370 * day && !next) {
        const end = noon.plus({ days: 1 });
        next = forNight(
          site,
          { start: noon.toMillis(), end: end.toMillis() },
          b.end,
        ).events[0];
        noon = end;
      }
    }
  }
  return {
    events,
    next,
    dark,
    bounds: b,
    illumination: Math.round(
      Illumination(Body.Moon, new Date(now)).phase_fraction * 100,
    ),
    phase: moonLabel(now),
  };
}
export function upcoming(site: Site, now: number) {
  const limit = DateTime.fromMillis(now, { zone: site.timezone })
    .plus({ days: 30 })
    .toMillis();
  const events: Observation[] = showers
    .filter((s) => {
      const t = Date.parse(timingStart(s.peak));
      const end =
        s.peak.kind === "range"
          ? Date.parse(s.peak.end)
          : t + (s.peak.kind === "date" ? day : 0);
      return end >= now && t < limit;
    })
    .map(showerEvent);
  for (
    let q = SearchMoonQuarter(new Date(now));
    q.time.date.getTime() < limit;
    q = NextMoonQuarter(q)
  ) {
    const at = q.time.date.toISOString();
    events.push({
      id: "phase-" + at,
      title: phaseNames[q.quarter],
      category: "Lunar phase",
      timing: { kind: "instant", at },
      ...source,
      equipment: "Unaided eyes",
      guide:
        q.quarter === 0
          ? "The Moon is near the Sun in the sky. Darker nights around new Moon favour faint targets."
          : "The phase occurs at the same instant worldwide. Look for the Moon during the local viewing window.",
    });
  }
  return events.sort((a, b) =>
    timingStart(a.timing).localeCompare(timingStart(b.timing)),
  );
}
export function localGuideForPeak(
  event: Observation,
  site: Site,
  now: number,
): Observation {
  if (event.window || event.title === "New Moon") return event;
  const peak = Date.parse(timingStart(event.timing)),
    noon = DateTime.fromMillis(peak, { zone: site.timezone }).set({
      hour: 12,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  const options = [noon.minus({ days: 1 }), noon, noon.plus({ days: 1 })]
    .flatMap(
      (n) =>
        forNight(
          site,
          { start: n.toMillis(), end: n.plus({ days: 1 }).toMillis() },
          now,
        ).events,
    )
    .filter((e) =>
      event.category === "Lunar phase"
        ? e.category === "Moon"
        : e.title === event.title,
    )
    .sort(
      (a, b) =>
        Math.abs(Date.parse(a.window!.best) - peak) -
        Math.abs(Date.parse(b.window!.best) - peak),
    );
  return options[0]
    ? {
        ...event,
        window: options[0].window,
        guide:
          event.guide +
          " " +
          (event.category === "Meteor shower"
            ? lunarContext(observer(site), Date.parse(options[0].window!.best))
            : ""),
      }
    : event;
}
