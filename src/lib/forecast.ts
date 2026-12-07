import type { Forecast } from "./model";
export const refreshSeconds = 3600;
export function parseForecast(data: unknown, fetchedAt: string): Forecast {
  const hourly = (
    data as { hourly?: { time?: unknown; cloud_cover?: unknown } } | null
  )?.hourly;
  if (
    !Array.isArray(hourly?.time) ||
    !Array.isArray(hourly.cloud_cover) ||
    hourly.time.length !== hourly.cloud_cover.length
  )
    throw Error("Invalid hourly forecast");
  const cover = hourly.cloud_cover;
  const hours = hourly.time.flatMap((v, i) =>
    Number.isSafeInteger(v) &&
    typeof cover[i] === "number" &&
    Number.isFinite(cover[i]) &&
    cover[i] >= 0 &&
    cover[i] <= 100
      ? [{ time: v * 1000, cover: cover[i] as number }]
      : [],
  );
  if (!hours.length) throw Error("No usable forecast hours");
  return { fetchedAt, hours };
}
export function cloudAt(forecast: Forecast | null, at: number) {
  return forecast?.hours.find((h) => at >= h.time && at < h.time + 3600000)
    ?.cover;
}
