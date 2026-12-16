import test from "node:test";
import assert from "node:assert/strict";
import { previousRange, reportRange, percentChange } from "../src/features/analytics/periods.js";

test("leap month and January rollover", () => {
  assert.equal(reportRange("month", null, "2024-02").date_to, "2024-02-29");
  assert.equal(previousRange("month", null, "2026-01").date_from, "2025-12-01");
  assert.equal(previousRange("day", "2026-01-01").date_to, "2025-12-31");
});
test("no misleading badges with missing baseline", () => {
  assert.equal(percentChange(100, undefined), null);
  assert.equal(percentChange(100, 0), null);
  assert.equal(percentChange(20, 100), -80);
});
