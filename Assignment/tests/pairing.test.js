import test from "node:test";
import assert from "node:assert/strict";
import { findMatches } from "../js/matcher.js";
import { markPairRecovered, pairKey, undoRecovery } from "../js/pairing.js";
import { readAppState, writeAppState } from "../js/storage.js";

const lostItem = {
  id: "lost-earbuds",
  type: "lost",
  title: "Lost black Apple earbuds",
  category: "Electronics",
  description: "Black Apple earbuds",
  date: "2026-12-17",
  location: "Cafeteria",
  status: "active",
  createdAt: "2026-12-18T09:30:00.000Z"
};
const foundItem = {
  id: "found-airpods",
  type: "found",
  title: "Found black AirPods",
  category: "Electronics",
  description: "Black Apple earbuds",
  date: "2026-12-18",
  location: "Canteen",
  status: "active",
  createdAt: "2026-12-18T11:10:00.000Z"
};

test("confirming a suggestion marks both items recovered with reciprocal links", () => {
  const recoveredAt = "2026-12-20T08:30:00.000Z";
  const result = markPairRecovered([lostItem, foundItem], lostItem.id, foundItem.id, recoveredAt, 95);

  assert.deepEqual(result.map((item) => ({
    status: item.status,
    recoveredAt: item.recoveredAt,
    matchedWith: item.matchedWith,
    matchedPct: item.matchedPct
  })), [
    { status: "recovered", recoveredAt, matchedWith: foundItem.id, matchedPct: 95 },
    { status: "recovered", recoveredAt, matchedWith: lostItem.id, matchedPct: 95 }
  ]);
  assert.equal(lostItem.status, "active");
  assert.equal(foundItem.status, "active");
});

test("rejected pairs persist in the app state and do not block later matches", () => {
  const previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };

  try {
    const state = {
      items: [lostItem, foundItem],
      matches: [{ lostId: lostItem.id, foundId: foundItem.id, pct: 95, reasons: [] }],
      rejectedPairs: [{ lostId: lostItem.id, foundId: foundItem.id }],
      recoveredPairs: []
    };
    writeAppState(state);
    const restoredState = readAppState();
    const rejectedKeys = new Set(restoredState.rejectedPairs.map((pair) => pairKey(pair.lostId, pair.foundId)));
    assert.deepEqual(findMatches(lostItem, restoredState.items, 40, rejectedKeys), []);
    assert.deepEqual(findMatches(foundItem, restoredState.items, 40, rejectedKeys), []);
    assert.equal(values.has("backtrack-state-v1"), true);
    assert.equal(values.has("backtrack-dismissed-pairs-v1"), false);

    const waitingLost = { ...lostItem, id: "waiting-lost", title: "Lost black earbuds" };
    const laterFound = { ...foundItem, id: "later-found", title: "Found black AirPods case", date: "2026-12-19" };
    const waitingMatches = findMatches(
      waitingLost,
      [lostItem, waitingLost, foundItem, laterFound],
      40,
      rejectedKeys
    );
    assert.equal(waitingMatches.some((match) => match.item.id === laterFound.id), true);
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test("recovered pair members never appear as match suggestions and can be undone together", () => {
  const recovered = markPairRecovered([lostItem, foundItem], lostItem.id, foundItem.id, "2026-12-20T08:30:00.000Z", 95);
  assert.deepEqual(findMatches(recovered[0], recovered), []);
  assert.deepEqual(findMatches({ ...lostItem, status: "recovered" }, recovered), []);

  const restored = undoRecovery(recovered, lostItem.id);
  assert.equal(restored[0].status, "active");
  assert.equal(restored[1].status, "active");
  assert.equal("matchedWith" in restored[0], false);
  assert.equal("matchedWith" in restored[1], false);
});
