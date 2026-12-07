import { useEffect, useState } from "react";
import { Cloud, CloudSun, RefreshCw } from "lucide-react";
import { formatTime, type Forecast, type Site } from "@/lib/model";
export function useConditions(site: Site) {
  const key = site.latitude + "," + site.longitude;
  const [result, setResult] = useState<{
    key: string;
    forecast: Forecast | null;
    failed: boolean;
  } | null>(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          "/api/forecast?lat=" + site.latitude + "&lon=" + site.longitude,
          { signal: controller.signal },
        );
        if (!response.ok) throw Error();
        const forecast = await response.json();
        if (!controller.signal.aborted)
          setResult({ key, forecast, failed: false });
      } catch {
        if (!controller.signal.aborted)
          setResult((last) => ({
            key,
            forecast: last?.key === key ? last.forecast : null,
            failed: true,
          }));
      }
    }
    void load();
    const timer = setInterval(load, 3600000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [key, site.latitude, site.longitude, attempt]);
  const match = result?.key === key ? result : null;
  return {
    forecast: match?.forecast ?? null,
    failed: match?.failed ?? false,
    loading: !match,
    retry: () => retry((v) => v + 1),
  };
}
export default function Conditions({
  weather,
  site,
  now,
  from,
  to,
}: {
  weather: ReturnType<typeof useConditions>;
  site: Site;
  now: number;
  from: number;
  to: number;
}) {
  const { forecast, failed, loading, retry } = weather;
  const hours =
    forecast?.hours.filter(
      (h) => h.time + 3600000 > Math.max(from, now) && h.time < to,
    ) || [];
  const stale =
    forecast && (failed || now - Date.parse(forecast.fetchedAt) > 2 * 3600000);
  return (
    <section className="panel conditions">
      <div className="section-heading">
        <span className="section-icon">
          <Cloud size={18} />
        </span>
        <h2>Cloud forecast</h2>
      </div>
      {hours.length > 0 ? (
        <>
          <p className="muted">Hourly cloud cover</p>
          <div className="hours">
            {hours.map((h) => (
              <div className="hour" key={h.time}>
                <time>{formatTime(h.time, site.timezone)}</time>
                <i>
                  <b style={{ width: h.cover + "%" }} />
                </i>
                <span>{h.cover}%</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="weather-empty">
          <CloudSun size={29} />
          <p>
            {loading
              ? "Fetching hourly conditions…"
              : failed
                ? "Cloud forecast unavailable"
                : "No forecast for this window"}
          </p>
          {failed && (
            <button onClick={retry}>
              <RefreshCw size={13} />
              Try again
            </button>
          )}
        </div>
      )}
      <footer>
        {forecast && (
          <span>
            {stale ? "Stale forecast · " : ""}Fetched{" "}
            {formatTime(forecast.fetchedAt, site.timezone, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
        )}
        <a href="https://open-meteo.com/">Open-Meteo ↗</a>
      </footer>
    </section>
  );
}
