import { calendarSources, showers } from "../src/lib/showers";
const year = new Date(Date.now() + 60 * 86400000).getUTCFullYear();
if (!calendarSources[year] || !showers.some((s) => s.year === year))
  throw Error("Refresh IMO catalogue coverage through " + year);
console.log("IMO catalogue covers the next 60 days through " + year);
