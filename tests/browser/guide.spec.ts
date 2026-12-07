import { expect, test } from "@playwright/test";
const now = new Date("2026-12-12T17:30:00Z");
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: now });
  await page.route("**/api/forecast?**", (route) =>
    route.fulfill({
      json: {
        fetchedAt: now.toISOString(),
        hours: Array.from({ length: 48 }, (_, i) => ({
          time: Date.parse("2026-12-12T00:00Z") + i * 3600000,
          cover: 38,
        })),
      },
    }),
  );
  await page.route("**/api/places?**", (route) =>
    route.fulfill({ json: { places: [] } }),
  );
});
test("permission denial, city selection, timed calendar and upcoming details", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: (_: unknown, fail: () => void) => fail() },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Choose location" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Location access" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search for a city" })
    .fill("New Delhi");
  await page.getByRole("button", { name: /New Delhi.*India/ }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page.getByText("Asia/Kolkata", { exact: false }).first(),
  ).toBeVisible();
  await expect(page.getByText("38%").first()).toBeVisible();
  await page.getByRole("button", { name: "Viewing details" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Add viewing window" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download ICS" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.ics$/);
  await expect(
    page.getByRole("link", { name: "Google Calendar" }),
  ).toHaveAttribute("href", /dates=.*Z%2F.*Z/);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Viewing details" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Upcoming", exact: true }).click();
  await page.getByRole("button", { name: /Geminids/ }).click();
  await expect(page.getByText("Predicted peak", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "International Meteor Organization" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.getByRole("button", { name: "New Delhi" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("polar daylight and unavailable forecast retain the next opportunity", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-06-21T12:00:00Z"));
  await page.route("**/api/forecast?**", (r) =>
    r.fulfill({ status: 503, json: { error: "unavailable" } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Choose location" }).click();
  await page.getByRole("button", { name: /Tromsø.*Norway/ }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText(/Sun stays above/)).toBeVisible();
  await expect(page.getByText("Next observing night")).toBeVisible();
  await expect(page.getByText("Cloud forecast unavailable")).toBeVisible();
  await page.getByRole("button", { name: "Viewing details" }).click();
  await expect(
    page.getByRole("button", { name: "Add viewing window" }),
  ).toBeVisible();
});
test("an older forecast cannot overwrite a newly selected place", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/forecast?lat=51.4779*", async (r) => {
    await hold;
    await r
      .fulfill({ json: { fetchedAt: now.toISOString(), hours: [] } })
      .catch(() => {});
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Choose location" }).click();
  await page.getByRole("button", { name: /Sydney.*Australia/ }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  release();
  await expect(
    page.getByRole("button", { name: "Sydney", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("38%").first()).toBeVisible();
});
