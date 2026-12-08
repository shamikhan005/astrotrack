# astrotrack

i built astrotrack because i wanted one place to keep track of what was happening in the sky. it started as a one-shot hobby project. now you can use it to figure out when to step outside and which way to look.

## planning a night out

pick your city or tap **use my location**. the first visit shows greenwich as a preview. your saved places stay in your browser, and the times follow the place you picked, even if you're planning a trip from another time zone.

**tonight** shows the moon, bright planets and active meteor showers. tap a target for its viewing window, compass direction and height above the horizon. check the hourly cloud forecast before heading out. if the forecast goes down, the sky calculations still work.

**upcoming** looks ahead 30 days for moon phases and meteor shower peaks. you can save the peak itself or a local viewing window to google calendar, outlook or an ics file.

## where the times come from

a viewing window opens when the target is at least 10° above a level horizon and the sun is at least 6° below it. for a meteor shower, the target is the patch of sky the meteors appear to come from. the suggested time is when the target is highest in the remaining window. a hill, a streetlight or a bank of clouds can still get in the way. [astronomy engine](https://github.com/cosinekitty/astronomy)

the shower catalogue covers the quadrantids, perseids, orionids and geminids for 2026 and 2027. when the next annual calendar comes out, update the dates and radiant positions in `src/lib/showers.ts`. the weekly check flags coverage gaps 60 days ahead. [meteor shower calendars](https://www.imo.net/calendar/)

## run it locally

you'll need node.js 22.13 or newer and npm. the free, non-commercial setup works without api keys.

```sh
npm ci
npm run dev
```

open [localhost:3000](http://localhost:3000). for a production build, run `npm run build` and then `npm start`.

## check your changes

```sh
npm run typecheck
npm run lint
npm test
npm run check:catalogue
npm run build
npx playwright install chromium
npm run test:e2e
```

the tests check sky positions against jpl horizons, rise and set times against the us naval observatory, and the full calendar flow on desktop and mobile. to try the live weather and city search services, run `node scripts/smoke.mjs http://localhost:3000` while the app is running.

## credits

- cloud forecasts and city search come from open-meteo, with place data from geonames. [open-meteo terms](https://open-meteo.com/en/terms)
- the sky chart uses hipparcos star positions distributed by olaf frohn through d3-celestial. [star catalogue](https://github.com/ofrohn/d3-celestial#data)
- the faded milky way photo is by eso/s. brunier. [original panorama](https://www.eso.org/public/images/eso0932a/)

## license

astrotrack’s own code is available under the [mit license](./license). the sky photo, star catalogue, fonts and other third-party materials keep their original licenses.
