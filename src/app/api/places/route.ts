import { readSite } from "@/lib/places";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 2 || query.length > 100)
    return Response.json({ error: "Enter a city name" }, { status: 400 });
  try {
    const params = new URLSearchParams({
      name: query,
      count: "8",
      language: "en",
      format: "json",
    });
    const r = await fetch(
      "https://geocoding-api.open-meteo.com/v1/search?" + params,
      { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) },
    );
    if (!r.ok) throw Error("HTTP " + r.status);
    const data = await r.json();
    if (
      !data ||
      typeof data !== "object" ||
      (data.results !== undefined && !Array.isArray(data.results))
    )
      throw Error("Invalid place response");
    return Response.json({
      places: (data.results || [])
        .map((p: unknown) => readSite(p))
        .filter(Boolean),
    });
  } catch (error) {
    console.warn(
      "City search failed",
      error instanceof Error ? error.message : "Upstream error",
    );
    return Response.json(
      { error: "City search temporarily unavailable" },
      { status: 503 },
    );
  }
}
