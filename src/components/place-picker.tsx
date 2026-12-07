"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, LocateFixed, MapPin, Search } from "lucide-react";
import Dialog from "./dialog";
import { cities, readSite, siteKey } from "@/lib/places";
import type { Site } from "@/lib/model";
export default function PlacePicker({
  saved,
  choose,
  close,
}: {
  saved: Site[];
  choose: (s: Site) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState(""),
    [remote, setRemote] = useState<{
      q: string;
      list: Site[];
      error: boolean;
    } | null>(null);
  const [message, setMessage] = useState(""),
    [locating, setLocating] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    const abort = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await fetch("/api/places?q=" + encodeURIComponent(q), {
          signal: abort.signal,
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!abort.signal.aborted)
          setRemote({ q, list: data.places, error: false });
      } catch {
        if (!abort.signal.aborted) setRemote({ q, list: [], error: true });
      }
    }, 280);
    return () => {
      clearTimeout(id);
      abort.abort();
    };
  }, [q]);
  function locate() {
    if (!navigator.geolocation) {
      setMessage("Location is unavailable. Search for a city below.");
      return;
    }
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (!active.current) return;
        const place = readSite({
          ...{ latitude: p.coords.latitude, longitude: p.coords.longitude },
          name: "My location",
        });
        setLocating(false);
        if (place) choose(place);
      },
      () => {
        if (active.current) {
          setLocating(false);
          setMessage(
            "Location access is unavailable. Search for a city below.",
          );
        }
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }
  const current = remote?.q === q ? remote : null;
  const local = [...saved, ...cities].filter((s) =>
    (s.name + " " + (s.country || "")).toLowerCase().includes(q.toLowerCase()),
  );
  const list = [...local, ...(current?.list || [])].filter(
    (s, i, a) => a.findIndex((other) => siteKey(other) === siteKey(s)) === i,
  );
  return (
    <Dialog title="Observing location" close={close}>
      <button className="action locate" onClick={locate} disabled={locating}>
        <LocateFixed size={17} />
        {locating ? "Locating…" : "Use my location"}
      </button>
      {message && <p role="status">{message}</p>}
      <label className="search">
        <Search size={18} />
        <input
          autoFocus
          placeholder="Search for a city"
          aria-label="Search for a city"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="small-label">
        {q
          ? "Search results"
          : saved.length
            ? "Saved places & cities"
            : "Choose a city"}
      </div>
      <div className="places">
        {list.map((s) => (
          <button key={siteKey(s)} onClick={() => choose(s)}>
            <MapPin size={16} />
            <span>
              {s.name}
              <small>{s.country || s.timezone}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      <p role="status" className="muted">
        {q.length >= 2 && !current
          ? "Searching cities…"
          : current?.error
            ? "Online search is unavailable. Saved places and listed cities are available."
            : !list.length
              ? "No matching cities. Try a nearby town."
              : ""}
      </p>
      <small className="muted">
        City data from{" "}
        <a href="https://open-meteo.com/en/docs/geocoding-api">
          Open-Meteo / GeoNames
        </a>
      </small>
    </Dialog>
  );
}
