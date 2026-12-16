import test from "node:test";
import assert from "node:assert/strict";
import { loadPages } from "../src/services/pagination.js";

for (const key of ["bookings", "payments", "rows", "options"]) {
  test(key + " reaches the last record", async () => {
    const request = async (path) =>
      path.includes("offset=5000")
        ? { [key]: ["target"], nextOffset: null }
        : { [key]: Array(5000).fill("first"), nextOffset: 5000 };
    const result = await loadPages(request, "/list?date=day", key);
    assert.equal(result[key][5000], "target");
  });
}

test("reject stalled pagination", async () => {
  await assert.rejects(loadPages(async () => ({ rows: [1], nextOffset: 1 }), "/list", "rows"));
});
