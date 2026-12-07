import type { Observation, Site, Timing } from "./model";

function validDay(day: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
function validInstant(value: string) {
  return (
    /T.*(Z|[+-]\d\d:\d\d)$/.test(value) &&
    validDay(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
  );
}
function compact(value: string) {
  return value.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}
// RFC 5545 folds octets, including the leading space on a continuation line.
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "",
    length = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += char;
    length += size;
  }
  return result;
}
export function calendar(
  event: Observation,
  site: Site,
  viewing: boolean,
  stamp = new Date(),
) {
  let timing: Timing = event.timing;
  if (viewing) {
    if (!event.window) return null;
    timing = {
      kind: "range",
      start: event.window.start,
      end: event.window.end,
    };
  }
  let start: string, end: string;
  const allDay = timing.kind === "date";
  if (timing.kind === "date") {
    if (!validDay(timing.date)) return null;
    start = timing.date;
    end = new Date(Date.parse(start) + 86400000).toISOString().slice(0, 10);
  } else {
    const from = timing.kind === "instant" ? timing.at : timing.start;
    const to = timing.kind === "instant" ? timing.at : timing.end;
    if (
      !validInstant(from) ||
      !validInstant(to) ||
      (timing.kind === "range" && Date.parse(to) <= Date.parse(from))
    )
      return null;
    start = new Date(from).toISOString();
    end = new Date(to).toISOString();
  }
  const title = viewing ? event.title + " · viewing window" : event.title;
  const description = [
    event.guide,
    event.activity,
    event.approximate ? "Approximate predicted peak." : "",
    event.sourceUrl,
  ]
    .filter(Boolean)
    .join("\n");
  const uid =
    event.id +
    (viewing
      ? "-" + site.latitude + "-" + site.longitude + "-" + start.slice(0, 10)
      : "") +
    "@astrotrack";
  const google = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: compact(start) + "/" + compact(end),
    details: description,
    location: site.name,
    ctz: site.timezone,
  });
  const outlook = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: title,
    startdt: start,
    enddt: end,
    allday: String(allDay),
    body: description,
    location: site.name,
  });
  const field = allDay ? ";VALUE=DATE:" : ":";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AstroTrack//Night guide//EN",
    "BEGIN:VEVENT",
    "UID:" + escapeText(uid),
    "DTSTAMP:" + compact(stamp.toISOString()),
    "DTSTART" + field + compact(start),
    ...(end !== start ? ["DTEND" + field + compact(end)] : []),
    "SUMMARY:" + escapeText(title),
    "LOCATION:" + escapeText(site.name),
    "DESCRIPTION:" + escapeText(description),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return {
    ics: lines.map(fold).join("\r\n") + "\r\n",
    google: "https://calendar.google.com/calendar/render?" + google,
    outlook: "https://outlook.live.com/calendar/0/deeplink/compose?" + outlook,
  };
}
