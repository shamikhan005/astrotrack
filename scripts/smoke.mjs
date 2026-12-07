const base = process.argv[2];
if (!base) throw Error("Supply a deployed preview or local origin");
const paths = [
  "/",
  "/api/places?q=Reykjavik",
  "/api/forecast?lat=64.15&lon=-21.94",
];
for (const path of paths) {
  const res = await fetch(new URL(path, base), {
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error(path + " returned " + res.status);
  if (path === "/") {
    if (!(await res.text()).includes("Tonight’s sky"))
      throw Error("Field guide missing");
  } else {
    const data = await res.json();
    if (
      path.includes("places") &&
      !data.places?.some((p) => p.timezone === "Atlantic/Reykjavik")
    )
      throw Error("Missing city results");
    if (
      path.includes("forecast") &&
      (!data.hours?.length || Date.now() - Date.parse(data.fetchedAt) > 7200000)
    )
      throw Error("Forecast unavailable or stale");
  }
  console.log("OK " + path);
}
