export const RECOVERED_RETENTION_DAYS = 30;
export const RECOVERED_RETENTION_MS = RECOVERED_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function reconcileRecoveredItems(items, now = Date.now()) {
  const nowIso = new Date(now).toISOString();
  const cutoff = now - RECOVERED_RETENTION_MS;
  const retained = [];
  let changed = false;
  let expiredCount = 0;

  for (const item of items) {
    if (item.status !== "recovered") {
      retained.push(item);
      continue;
    }

    const recoveredAt = Date.parse(item.recoveredAt);
    if (!Number.isFinite(recoveredAt)) {
      retained.push({ ...item, recoveredAt: nowIso });
      changed = true;
      continue;
    }
    if (recoveredAt <= cutoff) {
      changed = true;
      expiredCount += 1;
      continue;
    }
    retained.push(item);
  }

  return { items: retained, changed, expiredCount };
}
