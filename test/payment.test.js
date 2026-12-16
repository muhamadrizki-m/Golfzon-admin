import test from "node:test";
import assert from "node:assert/strict";
import {
  transactionAmount,
  paidBetween,
  averagePayMinutes,
} from "../src/features/operational/utils/payment.js";

test("recorded zero is not the quote", () => {
  const row = { amount: 150000, payment_status: "paid" };
  assert.equal(transactionAmount({ ...row, paid_amount: 0 }), 0);
  assert.equal(transactionAmount({ ...row, paid_amount: null }), 150000);
});

test("payment window ignores unknown and future dates", () => {
  const rows = [null, "2026-12-14T10:30:00+07:00", "2026-12-16"].map((paidAt) => ({
    status: "paid",
    paidAt,
    createdAt: "2026-12-14T10:00:00+07:00",
  }));
  const selected = paidBetween(rows, "2026-12-14", "2026-12-15");
  assert.equal(selected.length, 1);
  assert.equal(averagePayMinutes(selected), 30);
  assert.equal(averagePayMinutes([]), null);
});
