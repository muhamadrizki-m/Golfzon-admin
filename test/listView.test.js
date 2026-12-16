import test from "node:test";
import assert from "node:assert/strict";
import { pageView, statusView, matchesSearch } from "../src/features/operational/utils/listView.js";

test("status counts, search and last page after filtering", () => {
  assert.ok(matchesSearch("gz", null, "GZ-01"));
  const rows = Array.from({ length: 32 }, (_, i) => i);
  const { visible, tabs } = statusView(
    rows,
    [
      { id: "all", match: () => true },
      { id: "odd", match: (n) => n % 2, showCount: true },
    ],
    "odd",
  );
  assert.equal(tabs[1].count, 16);
  assert.deepEqual(pageView(visible, 3), { currentPage: 2, pageCount: 2, items: [31] });
  assert.equal(pageView([], 3).currentPage, 1);
});
