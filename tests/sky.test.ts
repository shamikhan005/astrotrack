import test from "node:test";
import assert from "node:assert/strict";
import { Body, SearchRiseSet } from "astronomy-engine";
import {
  observer,
  position,
  nightGuide,
  nightBounds,
  upcoming,
} from "../src/lib/sky";
import { cities, readSite, restore } from "../src/lib/places";
import { calendar } from "../src/lib/calendar";
import type { Observation } from "../src/lib/model";
const washington = {
  name: "Washington",
  latitude: 38.9,
  longitude: -77,
  timezone: "America/New_York",
};
const t = Date.parse("2025-03-15T05:00:00Z");
const obs = observer(washington);
test("JPL topocentric Jupiter in Sydney and a radiant that never rises", () => {
  // Horizons 599, coord@399, 151.2093,-33.8688,0, quantity 4, airless.
  const p = position(Body.Jupiter, observer(cities[3]), Date.parse("2025-03-15T09:00Z"));
  assert.ok(Math.abs(p.azimuth - 331.364808) < 1);
  assert.ok(Math.abs(p.altitude - 28.390548) < 1);
  const south = {name:"South Pole", latitude:-89.9, longitude:0, timezone:"UTC"};
  const night = nightGuide(south, Date.parse("2026-08-13T00:00Z"));
  assert.ok(night.dark.length > 0);
  assert.ok(night.events.every(e=>e.title !== "Perseids"));
});
test("JPL airless topocentric Moon and USNO sea-level rise/set, Washington DC", () => {
  // Horizons 301, coord@399, site -77,38.9,0, quantity 4, UTC 2025-03-15 05:00.
  const p = position(Body.Moon, obs, t);
  assert.ok(Math.abs(p.azimuth - 160.483376) < 1);
  assert.ok(Math.abs(p.altitude - 46.080162) < 1);
  // aa.usno.navy.mil/api/rstt/oneday?date=2025-03-15&coords=38.9,-77.0&tz=0
  for (const [body, dir, time] of [
    [Body.Moon, -1, "11:50"],
    [Body.Sun, 1, "11:19"],
    [Body.Sun, -1, "23:15"],
  ] as const) {
    const actual = SearchRiseSet(
      body,
      obs,
      dir,
      new Date("2025-03-15T00:00Z"),
      1,
    )!.date.getTime();
    assert.ok(
      Math.abs(actual - Date.parse("2025-03-15T" + time + "Z")) <= 180000,
    );
  }
});
test("Moon observing window uses the same UTC instants in all three exports", () => {
  const moon = nightGuide(washington, t).events.find(
    (e) => e.category === "Moon",
  )!;
  const w = moon.window!;
  assert.ok(Date.parse(w.end) > t && w.altitude >= 10);
  assert.ok(position(Body.Sun, obs, Date.parse(w.best)).altitude <= -5.99);
  const a = calendar(moon, washington, true)!,
    b = calendar(moon, washington, true)!;
  const utc = w.start.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  assert.ok(a.ics.includes("DTSTART:" + utc));
  assert.equal(a.ics.match(/UID:.+/)?.[0], b.ics.match(/UID:.+/)?.[0]);
  assert.ok(new URL(a.google).searchParams.get("dates")!.startsWith(utc));
  assert.equal(new URL(a.outlook).searchParams.get("startdt"), w.start);
});
test("legacy sites, equator, meridian and half-hour zones", () => {
  assert.equal(readSite({ latitude: 0, longitude: 0 })?.latitude, 0);
  assert.equal(
    restore(
      JSON.stringify({
        savedLocations: [
          {
            latitude: 28.61,
            longitude: 77.2,
            timezone: "America/New_York",
            city: "Delhi",
          },
        ],
      }),
    ).saved[0].timezone,
    "Asia/Kolkata",
  );
  assert.equal(readSite({ latitude: 91, longitude: 0 }), null);
  assert.ok(nightGuide(cities[3], t).events.length);
});
test("after midnight, DST boundaries and polar seasons", () => {
  assert.equal(
    nightBounds(washington, t).start,
    Date.parse("2025-03-14T16:00Z"),
  );
  for (const [when, hours] of [
    ["2025-03-08T18:00Z", 23],
    ["2025-11-01T18:00Z", 25],
  ] as const) {
    const b = nightBounds(washington, Date.parse(when));
    assert.equal((b.end - b.start) / 3600000, hours);
  }
  const summer = nightGuide(cities[5], Date.parse("2026-06-21T14:00Z"));
  assert.equal(summer.events.length, 0);
  assert.ok(summer.next?.window);
  const winter = nightGuide(cities[5], Date.parse("2026-12-21T14:00Z"));
  assert.ok(winter.events.length);
  for (const e of winter.events) assert.ok(e.window!.altitude >= 9.99);
});
test("date-only peaks, invalid dates, and cross-year activity", () => {
  const event: Observation = {
    id: "test",
    title: "Peak",
    category: "Meteor shower",
    timing: { kind: "date", date: "2026-10-21" },
    equipment: "Unaided eyes",
    source: "IMO",
    sourceUrl: "https://www.imo.net/calendar/",
    guide: "Look up.",
  };
  assert.match(
    calendar(event, cities[0], false)!.ics,
    /DTEND;VALUE=DATE:20261022/,
  );
  assert.equal(
    calendar(
      { ...event, timing: { kind: "date", date: "2026-02-30" } },
      cities[0],
      false,
    ),
    null,
  );
  assert.ok(
    upcoming(cities[1], Date.parse("2026-12-15T00:00Z")).some(
      (e) => e.title === "Quadrantids",
    ),
  );
});
