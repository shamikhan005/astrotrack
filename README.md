# AstroTrack

AstroTrack helps you choose when to step outside and where to look. Open **Tonight**, choose a city or use your device location, then select a Moon, planet, or meteor shower to see its observing window. **Upcoming** lists lunar phases and predicted major shower peaks over the next 30 days.

The first visit shows a labelled Greenwich preview. Device location is requested only when you choose it. Saved locations stay in your browser. City search uses Open-Meteo and GeoNames. During an outage you can still select a saved place, use your coordinates, or choose one of the bundled cities. Weather requests send coordinates rounded to two decimal places to Open-Meteo. [City data](https://open-meteo.com/en/docs/geocoding-api)

## Run locally

Use Node.js 22.13 or later and npm. The public, non-commercial configuration runs without API keys.

```sh
npm ci
npm run dev
```

Open [the local guide](http://localhost:3000). Use `npm run build` followed by `npm start` to serve the production build. Deploy with a Next.js Node runtime so the forecast and city-search routes can run.

## How to read an observation

- The Moon and Mercury, Venus, Mars, Jupiter and Saturn qualify while their centres are at least 10° above a level horizon and the Sun is at least 6° below it. Calculations use sea-level, airless topocentric coordinates. The suggested time is the highest sampled altitude in the remaining window, including its endpoints. The chart is an orientation aid. Local terrain, refraction, light pollution and atmospheric clarity affect actual visibility. [Astronomy Engine](https://github.com/cosinekitty/astronomy)
- Tonight follows the observing site’s civil time. After midnight, a dark morning stays with the preceding observing night. Polar summer and winter can have no twilight crossing. Compass directions reference true north and altitude is measured up from the horizon.
- The meteor catalogue covers the Quadrantids, Perseids, Orionids and Geminids for 2026 and 2027. Local windows use a drifting approximate radiant, active dates and local darkness. The predicted peak and the recommended local time can fall on different dates. Moonlight guidance applies at the recommended time. [IMO annual calendars](https://www.imo.net/calendar/)
- Cloud bars show hourly forecast sky coverage. Zero means clear in the model and a dash means missing coverage. Forecasts use UTC hours and refresh hourly through a shared server cache. After a failed refresh the guide can display its last successful response with a stale label. Data older than two hours is flagged. The guide calculates sky positions independently. Attribute Open-Meteo when reusing forecasts and review its terms before commercial operation. [Weather variables](https://open-meteo.com/en/docs) · [Service terms](https://open-meteo.com/en/terms)
- **Add viewing window** exports the local interval. **Add event to calendar** exports the global phase or published shower peak with its original timing precision. ICS uses stable occurrence identifiers, UTC instants and exclusive all-day end dates. Google Calendar and Outlook open a prefilled event. Select reminders in your calendar.

## Verification and operations

```sh
npm run typecheck
npm run lint
npm test
npm run check:catalogue
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts the production server automatically. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome or `PREVIEW_URL` to exercise an existing server. Browser tests use fixed dates and controlled weather. For a live provider check, run `node scripts/smoke.mjs https://your-preview.example` against the deployed revision.

Reference tests compare the Moon’s apparent altitude and azimuth against JPL Horizons and rise/set times against USNO, with matching observer coordinates, UTC and horizon assumptions. The test suite also covers daylight saving transitions, polar seasons, date-only peaks, calendar exports and forecast outages. [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) · [USNO rise/set service](https://aa.usno.navy.mil/data/RS_OneDay)

Pull requests and pushes run the application checks. The weekly health workflow checks upcoming catalogue coverage and the production site's live forecast and geocoding routes. Provider errors also appear in the server logs. The maintained production origin can be overridden with the GitHub Actions repository variable `ASTROTRACK_URL`.

Each autumn, open the new IMO annual calendar, add its source and that year’s independently reviewed activity ranges, peak dates/times or time ranges, and radiant data in `src/lib/showers.ts`. Check year-crossing Quadrantids activity and run the catalogue and reference tests. The health check fails when the next 60 days extend beyond the maintained catalogue.

## Sky chart

The orientation chart uses a magnitude-limited subset of Hipparcos star coordinates distributed with D3-Celestial by Olaf Frohn. The guide projects those star positions for the selected place and observing time. [D3-Celestial star data and attribution](https://github.com/ofrohn/d3-celestial#data)

## Later coverage

Launches and asteroid approaches belong in a separate space calendar with source-supplied schedule precision. Local eclipses, conjunctions and visible ISS passes will follow independent validation of each category.
