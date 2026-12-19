import test from "node:test";
import assert from "node:assert/strict";
import { RECOVERED_RETENTION_MS, reconcileRecoveredItems } from "../js/lifecycle.js";

const now = Date.parse("2026-12-19T12:00:00.000Z");

test("keeps recovered items until their 30-day retention expires", () => {
  const item = {
    id: "recovered",
    status: "recovered",
    recoveredAt: new Date(now - RECOVERED_RETENTION_MS + 1).toISOString()
  };

  const result = reconcileRecoveredItems([item], now);

  assert.deepEqual(result.items, [item]);
  assert.equal(result.changed, false);
  assert.equal(result.expiredCount, 0);
});

test("removes recovered items at the 30-day boundary but keeps active items", () => {
  const expired = {
    id: "expired",
    status: "recovered",
    recoveredAt: new Date(now - RECOVERED_RETENTION_MS).toISOString()
  };
  const active = { id: "active", status: "active" };

  const result = reconcileRecoveredItems([expired, active], now);

  assert.deepEqual(result.items, [active]);
  assert.equal(result.changed, true);
  assert.equal(result.expiredCount, 1);
});

test("starts the retention period for legacy recovered posts without a timestamp", () => {
  const item = { id: "legacy", status: "recovered" };

  const result = reconcileRecoveredItems([item], now);

  assert.deepEqual(result.items, [{ ...item, recoveredAt: new Date(now).toISOString() }]);
  assert.equal(result.changed, true);
  assert.equal(result.expiredCount, 0);
});
