import { useState } from "react";
import { CalendarPlus, Download, ExternalLink } from "lucide-react";
import Dialog from "./dialog";
import { calendar } from "@/lib/calendar";
import { compass, formatTime, type Observation, type Site } from "@/lib/model";
export function timingLabel(event: Observation, site: Site) {
  const t = event.timing,
    fmt = (s: string) =>
      formatTime(s, site.timezone, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      });
  if (t.kind === "date")
    return (
      formatTime(t.date, "UTC", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }) + " · date only"
    );
  if (t.kind === "instant") return fmt(t.at);
  return fmt(t.start) + " – " + fmt(t.end);
}
export default function Details({
  event,
  site,
  close,
}: {
  event: Observation;
  site: Site;
  close: () => void;
}) {
  const w = event.window,
    [mode, setMode] = useState<"view" | "event" | null>(null);
  const exportData = mode ? calendar(event, site, mode === "view") : null;
  const when = (s: string) =>
    formatTime(s, site.timezone, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  return (
    <Dialog title={event.title} close={close}>
      <div className="eyebrow">{event.category}</div>
      <p className="detail-guide">{event.guide}</p>
      <dl className="facts">
        <dt>{event.approximate ? "Predicted peak" : "Timing"}</dt>
        <dd>{timingLabel(event, site)}</dd>
        {event.activity && (
          <>
            <dt>Active dates</dt>
            <dd>{event.activity}</dd>
          </>
        )}
        {w && (
          <>
            <dt>Viewing window</dt>
            <dd>
              {when(w.start)} – {when(w.end)}
            </dd>
            <dt>
              {event.category === "Meteor shower"
                ? "Radiant at best time"
                : "Where to look"}
            </dt>
            <dd>
              {compass(w.azimuth)} · {Math.round(w.altitude)}° high at{" "}
              {when(w.best)}
            </dd>
          </>
        )}
        <dt>Equipment</dt>
        <dd>{event.equipment}</dd>
      </dl>
      <p className="muted">
        Viewing windows require the target or meteor radiant to be at least 10°
        above a level horizon and the Sun at least 6° below it. Terrain, haze
        and city lights affect what you can see.
      </p>
      <a
        className="source-link"
        href={event.sourceUrl}
        target="_blank"
        rel="noreferrer"
      >
        {event.source} <ExternalLink size={13} />
      </a>
      <div className="export-actions">
        {w && (
          <button className="action" onClick={() => setMode("view")}>
            <CalendarPlus size={16} />
            Add viewing window
          </button>
        )}
        {(!w ||
          event.category === "Lunar phase" ||
          event.category === "Meteor shower") && (
          <button className="outline" onClick={() => setMode("event")}>
            Add event to calendar
          </button>
        )}
      </div>
      {mode &&
        (exportData ? (
          <div className="export-links" aria-label="Calendar formats">
            <a
              download={
                "astrotrack-" +
                event.title.toLowerCase().replace(/\s+/g, "-") +
                ".ics"
              }
              href={
                "data:text/calendar;charset=utf-8," +
                encodeURIComponent(exportData.ics)
              }
            >
              <Download size={14} />
              Download ICS
            </a>
            <a href={exportData.google} target="_blank" rel="noreferrer">
              Google Calendar ↗
            </a>
            <a href={exportData.outlook} target="_blank" rel="noreferrer">
              Outlook ↗
            </a>
          </div>
        ) : (
          <p>Calendar timing unavailable.</p>
        ))}
    </Dialog>
  );
}
