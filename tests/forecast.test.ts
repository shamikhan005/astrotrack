import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudAt, parseForecast } from "../src/lib/forecast";
test("missing forecasts remain unknown, zero cloud cover is preserved", () => {
  const f = parseForecast(
    { hourly: { time: [0, 3600, 7200], cloud_cover: [0, null, 87] } },
    new Date(0).toISOString(),
  );
  assert.equal(cloudAt(f, 0), 0);
  assert.equal(cloudAt(f, 3600000), undefined);
  assert.equal(cloudAt(f, 7500000), 87);
  assert.throws(() =>
    parseForecast({ hourly: { time: [], cloud_cover: [10] } }, ""),
  );
});
