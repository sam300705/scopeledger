// Public characterization only. Production sources remain unchanged.
import {test} from "node:test";
import assert from "node:assert/strict";
import {calendarDay} from "../../../../lib/calendar.ts";
import {preview} from "../../../../features/entitlements/preview.ts";
import {scope} from "../../../../features/entitlements/example.ts";

const effective = "2026-03-05T23:59:59.999Z";
test("UTC fixture keeps the UI cutoff day at the eligibility boundary", () => {
  assert.equal(calendarDay("UTC", new Date(effective)), "2026-03-05");
  assert.equal(calendarDay("UTC", new Date("2026-03-06T00:00:00Z")), "2026-03-06");
});
test("a local date gate can admit a different day from the UTC worksheet", () => {
  const day = new Date(effective);
  assert.equal(calendarDay("Asia/Kolkata", day), "2026-03-06");
  assert.equal(calendarDay("America/New_York", day), "2026-03-05");
  const next = "2026-03-06";
  assert.equal(next > calendarDay("UTC", day), true);
  assert.equal(next > calendarDay("Asia/Kolkata", day), false);
});
test("missing reviewed history stays unknown at day-end", () => {
  const result = preview(scope, {effective, known:effective, demand:4});
  assert.equal(result.status, "unknown");
  assert.equal(result.covered, null);
  assert.equal(result.excess, null);
});
