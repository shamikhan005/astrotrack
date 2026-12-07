import { unstable_cache } from "next/cache";
import { parseForecast, refreshSeconds } from "@/lib/forecast";
import { validCoords } from "@/lib/places";
const getForecast = unstable_cache(
  async (lat: string, lon: string) => {
    try {
      const q = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        hourly: "cloud_cover",
        timeformat: "unixtime",
        timezone: "GMT",
        forecast_days: "3",
        past_days: "1",
      });
      const res = await fetch("https://api.open-meteo.com/v1/forecast?" + q, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw Error("HTTP " + res.status);
      return parseForecast(await res.json(), new Date().toISOString());
    } catch (error) {
      console.warn(
        "Forecast refresh failed",
        error instanceof Error ? error.message : "Upstream error",
      );
      throw error;
    }
  },
  ["hourly-cloud-v1"],
  { revalidate: refreshSeconds },
);
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams,
    lat = q.get("lat"),
    lon = q.get("lon");
  if (!lat?.trim() || !lon?.trim() || !validCoords(Number(lat), Number(lon)))
    return Response.json({ error: "Invalid coordinates" }, { status: 400 });
  try {
    return Response.json(
      await getForecast(Number(lat).toFixed(2), Number(lon).toFixed(2)),
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch {
    return Response.json(
      { error: "Cloud forecast unavailable" },
      { status: 503 },
    );
  }
}
