export function pairKey(firstId, secondId) {
  return JSON.stringify([firstId, secondId].sort());
}

export function markItemRecovered(items, itemId, recoveredAt) {
  const target = items.find((item) => item.id === itemId);
  if (!target || target.status === "recovered") {
    throw new Error("Only an active item can be marked recovered.");
  }

  return items.map((item) => {
    if (item.id !== itemId) return item;
    const { matchedWith, matchedPct, ...standaloneItem } = item;
    return { ...standaloneItem, status: "recovered", recoveredAt };
  });
}

export function undoRecovery(items, itemId) {
  const target = items.find((item) => item.id === itemId);
  if (!target || target.status !== "recovered") {
    throw new Error("Only a recovered item can be restored.");
  }

  const partner = target.matchedWith && items.find((item) => item.id === target.matchedWith);
  const restoreIds = new Set([itemId]);
  if (partner?.status === "recovered" && partner.matchedWith === itemId) restoreIds.add(partner.id);

  return items.map((item) => {
    if (!restoreIds.has(item.id)) return item;
    const { recoveredAt, matchedWith, matchedPct, ...activeItem } = item;
    return { ...activeItem, status: "active" };
  });
}
