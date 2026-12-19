export function pairKey(firstId, secondId) {
  return JSON.stringify([firstId, secondId].sort());
}

export function markPairRecovered(items, lostId, foundId, recoveredAt, matchedPct) {
  const lost = items.find((item) => item.id === lostId);
  const found = items.find((item) => item.id === foundId);
  if (!lost || !found || lost.type !== "lost" || found.type !== "found" ||
      lost.status === "recovered" || found.status === "recovered") {
    throw new Error("Only an active lost and found pair can be reunited.");
  }

  return items.map((item) => {
    if (item.id === lostId) return { ...item, status: "recovered", recoveredAt, matchedWith: foundId, matchedPct };
    if (item.id === foundId) return { ...item, status: "recovered", recoveredAt, matchedWith: lostId, matchedPct };
    return item;
  });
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
