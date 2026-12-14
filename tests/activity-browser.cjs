// Optional local check. Requires Playwright, Chromium and a selected sample workspace.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { test } = require("node:test");

test("sample history supports keyboard navigation and a narrow viewport", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: "http://localhost:5173" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/workspace"),
    page.goto("/signin-with-chatgpt"),
  ]);
  const snapshot = await response.json();
  assert.equal(snapshot.workspace?.demo, 1, "Select a fictional workspace first");
  assert.equal(snapshot.events.length, 4);
  // Exercise UI boundaries against actual local D1 with smaller pages.
  await page.route("**/api/events?*", route => {
    const url = new URL(route.request().url());
    url.searchParams.set("limit", "2");
    return route.continue({ url: url.href });
  });
  await page.getByRole("button", { name: "Activity log" }).press("Enter");
  const rows = page.locator(".audit-row");
  await page.getByText("Page 1 · 2 events").waitFor();
  const first = await rows.allTextContents();
  assert.equal(first.length, 2);
  await page.getByRole("button", { name: "Older events" }).press("Enter");
  await page.getByText("Page 2 · 2 events").waitFor();
  assert.notDeepEqual(await rows.allTextContents(), first);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Newer events" }).press("Enter");
  await page.getByText("Page 1 · 2 events").waitFor();
  assert.deepEqual(await rows.allTextContents(), first);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
});
