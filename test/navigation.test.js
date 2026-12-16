import test from "node:test";
import assert from "node:assert/strict";
import { navigationFor } from "../src/navigation.js";

test("staff only see permitted room actions", () => {
  const it = ["it-ruangan", "it-unit"];
  const facility = ["fas-ruangan", "fas-slot"];
  for (const allowed of [it, facility, [...facility, ...it]]) {
    for (const id of allowed) {
      const { parent, tabs } = navigationFor(id, allowed);
      assert.equal(parent, allowed[0]);
      assert.deepEqual(
        tabs.map(([key]) => key),
        allowed,
      );
    }
  }
});

test("subviews activate their parent menu", () => {
  for (const [main, sub] of [
    ["cs-monitoring", "cs-my-tickets"],
    ["operasional-booking", "operasional-checkin"],
  ]) {
    assert.equal(navigationFor(sub, [main, sub]).parent, main);
  }
});
