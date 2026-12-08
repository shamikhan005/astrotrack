"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  Cloud,
  Compass,
  Eye,
  MapPin,
  Moon,
  Orbit,
  ScanLine,
  Stars,
  Sun,
  Telescope,
} from "lucide-react";
import { cities, restore, siteKey, storageKey } from "@/lib/places";
import { nightGuide, upcoming, localGuideForPeak } from "@/lib/sky";
import {
  compass,
  formatTime,
  timingStart,
  type Observation,
  type Site,
} from "@/lib/model";
import { cloudAt } from "@/lib/forecast";
import { calendarSources } from "@/lib/showers";
import PlacePicker from "./place-picker";
import Details from "./event-details";
import Link from "next/link";
import Conditions, { useConditions } from "./conditions";
import SkyChart from "./sky-chart";

function listen(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
function stored() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}
const blank = () => null;
const icons = {
  Moon: Moon,
  Planet: Orbit,
  "Meteor shower": Stars,
  "Lunar phase": Moon,
};
function dateText(t: string | number, zone: string) {
  return formatTime(t, zone, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
function EventRow({
  event,
  site,
  onOpen,
  upcomingView,
}: {
  event: Observation;
  site: Site;
  onOpen: () => void;
  upcomingView: boolean;
}) {
  const Icon = icons[event.category],
    at = timingStart(event.timing);
  const timeZone = event.timing.kind === "date" ? "UTC" : site.timezone;
  return (
    <button className="event-row" onClick={onOpen}>
      <span className="row-time">
        {upcomingView
          ? formatTime(at, timeZone, { month: "short", day: "numeric" })
          : formatTime(event.window!.start, timeZone)}
        {!upcomingView && <small>{formatTime(event.window!.start, timeZone, {weekday:"short"})}</small>}
      </span>
      <span
        className={
          "target-icon type-" + event.category.split(" ")[0].toLowerCase()
        }
      >
        <Icon size={19} />
      </span>
      <span className="row-description">
        <strong>{event.title}</strong>
        <small>
          {event.category}
          {upcomingView && event.approximate ? " · predicted peak" : ""}
        </small>
      </span>
      {event.window && (
        <span className="row-direction">
          {compass(event.window.azimuth)} <span>·</span>{" "}
          {Math.round(event.window.altitude)}°
          <small>at {formatTime(event.window.best, site.timezone)}</small>
        </span>
      )}
      <ChevronRight className="row-arrow" size={17} />
    </button>
  );
}
export default function FieldGuide({ initialTime }: { initialTime: number }) {
  const raw = useSyncExternalStore(listen, stored, blank);
  const prefs = useMemo(() => restore(raw), [raw]);
  const [sessionPlace, setSessionPlace] = useState<Site | null>(null);
  const site = sessionPlace || prefs.current || cities[0],
    preview = !sessionPlace && !prefs.current;
  const [now, setNow] = useState(initialTime),
    [tab, setTab] = useState<"Tonight" | "Upcoming">("Tonight");
  const [picker, setPicker] = useState(false),
    [detail, setDetail] = useState<Observation | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  const sky = useMemo(() => nightGuide(site, now), [site, now]),
    up = useMemo(() => upcoming(site, now), [site, now]);
  const weather = useConditions(site);
  const featured = sky.events[0] || sky.next,
    win = featured?.window;
  const nextNight = !sky.events.length;
  const observationDate = sky.bounds.start;
  const remaining = sky.dark.filter((n) => n.end > now);
  const showPicker = () => setPicker(true);
  function choose(s: Site) {
    const saved = [
      s,
      ...prefs.saved.filter((other) => siteKey(other) !== siteKey(s)),
    ];
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          version: 1,
          currentLocation: s,
          savedLocations: saved,
        }),
      );
      window.dispatchEvent(new Event("storage"));
      setSessionPlace(null);
    } catch {
      setSessionPlace(s);
    }
    setDetail(null);
    setPicker(false);
  }
  const fmt = (v: string | number) => formatTime(v, site.timezone);
  const open = (e: Observation) => setDetail(localGuideForPeak(e, site, now));
  const cloud = win
    ? cloudAt(weather.forecast, Date.parse(win.best))
    : undefined;
  const staleWeather =
    weather.forecast &&
    (weather.failed || now - Date.parse(weather.forecast.fetchedAt) > 7200000);
  const dateTitle = dateText(now, site.timezone);
  const hasCoverage = Boolean(
    calendarSources[new Date(now + 30 * 86400000).getUTCFullYear()],
  );
  return (
    <>
      <header className="topbar">
        <div className="shell nav">
          <Link
            className="brand"
            href="/"
            onClick={() => setTab("Tonight")}
            aria-label="AstroTrack home"
          >
            <span className="brand-mark">
              <Orbit size={26} strokeWidth={1.7} />
            </span>
            Astro<span>Track</span>
          </Link>
          <nav aria-label="Main navigation">
            {(["Tonight", "Upcoming"] as const).map((name) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => setTab(name)}
              >
                {name === "Tonight" ? (
                  <Telescope size={16} />
                ) : (
                  <CalendarDays size={16} />
                )}{" "}
                {name}
              </button>
            ))}
          </nav>
          <button className="place-button" onClick={showPicker}>
            <MapPin size={15} />
            <span>{preview ? "Choose location" : site.name}</span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>
      <main className="shell">
        <div className="page-heading">
          <div>
            <div className="eyebrow date-line">
              <span className="live-dot" />
              {dateTitle}
            </div>
            <h1>{tab === "Tonight" ? "Tonight’s sky" : "Upcoming events"}</h1>
            <p className="guide-intro">
              Find when to see the Moon, planets and meteors. Check clouds and
              save viewing times to your calendar.
            </p>
            <p className="location-line">
              <MapPin size={15} />
              {preview ? "Preview from " : ""}
              {site.name}
              {site.country ? ", " + site.country : ""}
              <span>·</span>
              {site.timezone.replaceAll("_", " ")}
            </p>
          </div>
          <div className="heading-symbol" aria-hidden="true">
            <Telescope size={52} strokeWidth={1} />
          </div>
        </div>
        {tab === "Tonight" ? (
          <>
            {nextNight && (
              <div className="notice">
                {sky.dark.length
                  ? "No remaining target reaches 10° during tonight’s dark hours."
                  : "The Sun stays above the civil twilight threshold this observing night."}{" "}
                {featured ? "The next opportunity is below." : ""}
              </div>
            )}
            {featured && win && (
              <section className="feature">
                <div className="feature-text">
                  <div className="eyebrow warm">
                    {nextNight
                      ? "Next observing night"
                      : "Featured viewing window"}
                  </div>
                  <h2>{featured.title}</h2>
                  <p className="feature-summary">
                    {featured.category === "Meteor shower"
                      ? "Watch for meteors across an open sky."
                      : featured.category === "Moon"
                        ? featured.guide.split(". ")[0]
                        : "Naked-eye planet"}
                    {nextNight
                      ? " · " +
                        formatTime(win.best, site.timezone, {
                          month: "short",
                          day: "numeric",
                        })
                      : ""}
                  </p>
                  <div className="feature-stats">
                    <div>
                      <span>
                        <Clock3 /> Best time
                      </span>
                      <strong>{fmt(win.best)}</strong>
                    </div>
                    <div>
                      <span>
                        <Compass /> Look{" "}
                        {featured.category === "Meteor shower"
                          ? "toward"
                          : "to"}
                      </span>
                      <strong>
                        {compass(win.azimuth)}{" "}
                        <small>· {Math.round(win.altitude)}°</small>
                      </strong>
                    </div>
                    <div>
                      <span>
                        <Cloud /> Cloud cover
                      </span>
                      <strong>
                        {cloud === undefined ? "—" : cloud + "%"}
                        {staleWeather && cloud !== undefined && (
                          <small> stale</small>
                        )}
                      </strong>
                    </div>
                  </div>
                  <button className="action" onClick={() => open(featured)}>
                    Viewing details <ArrowRight size={16} />
                  </button>
                </div>
                <div className="chart-wrap">
                  <div className="chart-label">
                    <ScanLine size={14} /> Sky at {fmt(win.best)}
                  </div>
                  <SkyChart site={site} event={featured} />
                </div>
              </section>
            )}
            <div className="lower-grid">
              <section className="panel timeline">
                <div className="section-heading">
                  <span className="section-icon">
                    <Clock3 size={18} />
                  </span>
                  <h2>Night timeline</h2>
                  <span className="counter">{sky.events.length}</span>
                </div>
                <p className="muted">
                  Viewing windows ·{" "}
                  {formatTime(observationDate, site.timezone, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
                <div className="event-list">
                  {sky.events.map((e) => (
                    <EventRow
                      key={e.id}
                      event={e}
                      site={site}
                      upcomingView={false}
                      onOpen={() => open(e)}
                    />
                  ))}
                </div>
                {!sky.events.length && (
                  <p className="muted">
                    No qualifying windows remain this night.
                  </p>
                )}
              </section>
              <aside>
                <Conditions
                  weather={weather}
                  site={site}
                  now={now}
                  from={remaining[0]?.start ?? now}
                  to={remaining.at(-1)?.end ?? sky.bounds.end}
                />
                <section className="panel almanac">
                  <div className="section-heading">
                    <span className="section-icon">
                      <Moon size={17} />
                    </span>
                    <h2>Night almanac</h2>
                  </div>
                  <div>
                    <Moon size={16} />
                    <span>{sky.phase}</span>
                    <strong>{sky.illumination}% lit</strong>
                  </div>
                  <div>
                    <Sun size={16} />
                    <span>Civil dusk</span>
                    <strong>
                      {sky.dark[0] && sky.dark[0].start > sky.bounds.start
                        ? fmt(sky.dark[0].start)
                        : "No crossing"}
                    </strong>
                  </div>
                  <div>
                    <Sun size={16} />
                    <span>Civil dawn</span>
                    <strong>
                      {sky.dark.at(-1) && sky.dark.at(-1)!.end < sky.bounds.end
                        ? fmt(sky.dark.at(-1)!.end)
                        : "No crossing"}
                    </strong>
                  </div>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <section className="panel upcoming">
            <div className="section-heading">
              <span className="section-icon">
                <CalendarDays size={18} />
              </span>
              <h2>Next 30 days</h2>
              <span className="counter">{up.length}</span>
            </div>
            <p className="muted">Lunar phases and major meteor shower peaks</p>
            {!hasCoverage && (
              <p className="notice">
                Meteor catalogue coverage is incomplete for this period.
              </p>
            )}
            <div className="event-list">
              {up.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  site={site}
                  upcomingView
                  onOpen={() => open(e)}
                />
              ))}
            </div>
          </section>
        )}
        <footer className="page-footer">
          <span>
            <Orbit size={15} /> AstroTrack
          </span>
          <a href="https://www.eso.org/public/images/eso0932a/">
            Sky photo: ESO/S. Brunier
          </a>
          <span>
            <Eye size={14} /> All observing times in{" "}
            {site.timezone.replaceAll("_", " ")}
          </span>
        </footer>
      </main>
      {picker && (
        <PlacePicker
          saved={prefs.saved}
          choose={choose}
          close={() => setPicker(false)}
        />
      )}
      {detail && (
        <Details event={detail} site={site} close={() => setDetail(null)} />
      )}
    </>
  );
}
