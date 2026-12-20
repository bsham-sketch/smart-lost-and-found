import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const pairingSource = await readFile(new URL("../js/pairing.js", import.meta.url), "utf8");
const pairingModuleUrl = `data:text/javascript;base64,${Buffer.from(pairingSource).toString("base64")}`;
const { markItemRecovered, undoRecovery } = await import(pairingModuleUrl);

const items = [
  { id: "lost-1", type: "lost", status: "active", title: "Lost watch" },
  { id: "found-1", type: "found", status: "active", title: "Found watch" },
  { id: "lost-2", type: "lost", status: "active", title: "Lost bag" }
];

test("confirming one item moves only that item to recovered", () => {
  const recoveredAt = "2026-12-20T12:00:00.000Z";
  const result = markItemRecovered(items, "lost-1", recoveredAt);

  assert.deepEqual(result.map(({ id, status }) => [id, status]), [
    ["lost-1", "recovered"],
    ["found-1", "active"],
    ["lost-2", "active"]
  ]);
  assert.equal(result[0].recoveredAt, recoveredAt);
});

test("undoing a standalone recovery restores only the selected item", () => {
  const recovered = markItemRecovered(items, "lost-1", "2026-12-20T12:00:00.000Z");
  const result = undoRecovery(recovered, "lost-1");

  assert.deepEqual(result, items);
});
