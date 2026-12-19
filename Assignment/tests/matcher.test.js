import test from "node:test";
import assert from "node:assert/strict";
import { findMatches, normalizeText, scoreMatch } from "../js/matcher.js";

const lostEarbuds = {
  id: "lost",
  type: "lost",
  title: "Lost black Apple earbuds",
  category: "Electronics",
  description: "Small black AirPods case with Apple earbuds inside.",
  date: "2026-12-17",
  location: "Cafeteria, near the window seats",
  status: "active",
  createdAt: "2026-12-18T09:30:00.000Z"
};
const foundAirPods = {
  id: "found",
  type: "found",
  title: "Found black AirPods near the cafeteria",
  category: "Electronics",
  description: "Black Apple earbuds in a compact case.",
  date: "2026-12-18",
  location: "Canteen, west entrance",
  status: "active",
  createdAt: "2026-12-18T11:10:00.000Z"
};

test("normalizes punctuation, stop words, and plurals", () => {
  assert.deepEqual(normalizeText("Found the black earbuds, near my bags and glasses!"), ["black", "earbud", "bag", "glass"]);
});

test("strongly matches the campus earbuds and AirPods example", () => {
  const result = scoreMatch(lostEarbuds, foundAirPods);
  assert.ok(result.pct >= 90, `Expected a high score, received ${result.pct}%`);
  assert.ok(result.reasons.some((reason) => reason.includes("Similar item:")));
  assert.ok(result.reasons.includes("Colour: Black"));
  assert.ok(result.reasons.includes("Same area"));
});

test("matches shoe and bag synonyms used in the illustrated demo cards", () => {
  const lostShoes = { ...lostEarbuds, title: "Lost red running shoes", description: "Bright red trainers", category: "Clothing", location: "Gym entrance" };
  const foundShoe = { ...foundAirPods, title: "Found a red sneaker", description: "Single red shoe", category: "Clothing", location: "Campus gym" };
  const lostBag = { ...lostEarbuds, title: "Lost brown leather shoulder bag", description: "Small handbag", category: "Bags", location: "Library" };
  const foundBag = { ...foundAirPods, title: "Found a brown tote", description: "Leather bag", category: "Bags", location: "Library reading room" };
  assert.ok(scoreMatch(lostShoes, foundShoe).pct >= 80);
  assert.ok(scoreMatch(lostBag, foundBag).pct >= 80);
});

test("suggests the seeded camera, wristwatch, and sunglasses pairs", () => {
  const pairs = [
    [
      { ...lostEarbuds, type: "lost", title: "Missing compact camera", description: "Small black camera with a wrist strap.", category: "Electronics", date: "2026-12-18", location: "Arts building" },
      { ...foundAirPods, type: "found", title: "Found a compact camera", description: "Black Polaroid-style camera.", category: "Electronics", date: "2026-12-19", location: "Arts building" }
    ],
    [
      { ...lostEarbuds, type: "lost", title: "Lost silver wristwatch", description: "Minimal silver watch with a metal strap.", category: "Accessories", date: "2026-12-18", location: "Lecture hall" },
      { ...foundAirPods, type: "found", title: "Found a silver wristwatch", description: "Minimal silver watch with a metal strap.", category: "Accessories", date: "2026-12-19", location: "Lecture hall B" }
    ],
    [
      { ...lostEarbuds, type: "lost", title: "Lost black sunglasses", description: "Black-framed sunglasses in a hard case.", category: "Accessories", date: "2026-12-17", location: "Courtyard" },
      { ...foundAirPods, type: "found", title: "Found black sunglasses", description: "Black-framed sunglasses in a hard case.", category: "Accessories", date: "2026-12-18", location: "Courtyard benches" }
    ]
  ];

  for (const [lost, found] of pairs) {
    assert.ok(scoreMatch(lost, found).pct >= 60, `${lost.title} should match ${found.title} at 60% or higher`);
  }
});

test("suggests matches for the new scarf, backpack, and headphones reports", () => {
  const pairs = [
    [
      { ...lostEarbuds, title: "Lost wool scarf", description: "Soft knitted scarf with a fringe.", category: "Clothing", date: "2026-12-15", location: "Central library" },
      { ...foundAirPods, title: "Navy wool scarf", description: "A soft knitted scarf left folded on a chair.", category: "Clothing", date: "2026-12-16", location: "Central library" }
    ],
    [
      { ...lostEarbuds, title: "Lost campus backpack", description: "Daypack with a padded laptop sleeve.", category: "Bags", date: "2026-12-17", location: "Library reading room" },
      { ...foundAirPods, title: "Found a leather shoulder bag", description: "Leather tote left beside the study tables.", category: "Bags", date: "2026-12-18", location: "Library reading room" }
    ],
    [
      { ...lostEarbuds, title: "Lost over-ear headphones", description: "Black padded headset with a coiled cable.", category: "Electronics", date: "2026-12-17", location: "Media lab" },
      { ...foundAirPods, title: "Found over-ear headphones", description: "Black padded headphones with a coiled cable.", category: "Electronics", date: "2026-12-18", location: "Media lab" }
    ]
  ];

  for (const [lost, found] of pairs) {
    assert.ok(scoreMatch(lost, found).pct >= 60, `${lost.title} should match ${found.title} at 60% or higher`);
  }
});

test("does not suggest matches for the new umbrella and notebook reports", () => {
  const lostItems = [
    { ...lostEarbuds, title: "Lost black folding umbrella", description: "Compact umbrella with a hooked handle.", category: "Other" },
    { ...lostEarbuds, title: "Lost spiral notebook", description: "White spiral notebook with lecture notes inside.", category: "Books & notes" }
  ];
  const foundItems = [
    { ...foundAirPods, title: "Navy wool scarf", description: "A soft knitted scarf left folded on a chair.", category: "Clothing" },
    { ...foundAirPods, title: "Found a leather shoulder bag", description: "Leather tote left beside the study tables.", category: "Bags" },
    { ...foundAirPods, title: "Found over-ear headphones", description: "Black padded headphones with a coiled cable.", category: "Electronics" }
  ];

  for (const lost of lostItems) {
    assert.deepEqual(findMatches(lost, [lost, ...foundItems]), [], `${lost.title} should remain unmatched`);
  }
});

test("does not confuse over-ear headphones with small earbuds", () => {
  const foundHeadphones = { ...foundAirPods, title: "Found over-ear headphones", description: "Black padded headset", category: "Electronics" };
  assert.equal(scoreMatch(lostEarbuds, foundHeadphones).pct, 0);
});

test("returns zero when there is no shared item concept", () => {
  const unrelated = { ...foundAirPods, title: "Found a blue umbrella", description: "Folding umbrella" };
  assert.deepEqual(scoreMatch(lostEarbuds, unrelated), { pct: 0, reasons: [] });
});

test("missing colour and location remain neutral", () => {
  const missingDetails = { ...foundAirPods, title: "Found AirPods", description: "", location: "" };
  const result = scoreMatch(lostEarbuds, missingDetails);
  assert.ok(result.pct >= 60);
  assert.ok(!result.reasons.some((reason) => reason.startsWith("Colour:")));
  assert.ok(!result.reasons.includes("Same area"));
});

test("found date earlier than lost date lowers the weighted score", () => {
  const tooEarly = { ...foundAirPods, date: "2026-12-10" };
  assert.ok(scoreMatch(lostEarbuds, tooEarly).pct < scoreMatch(lostEarbuds, foundAirPods).pct);
});

test("different categories apply the specified penalty", () => {
  const sameCategory = scoreMatch(lostEarbuds, foundAirPods).pct;
  const differentCategory = scoreMatch(lostEarbuds, { ...foundAirPods, category: "Other" }).pct;
  assert.ok(differentCategory < sameCategory);
});

test("recovered reports are excluded from suggestions", () => {
  const recoveredLost = { ...lostEarbuds, status: "recovered" };
  const recoveredFound = { ...foundAirPods, status: "recovered" };
  assert.equal(scoreMatch(recoveredLost, foundAirPods).pct, 0);
  assert.deepEqual(findMatches(recoveredLost, [recoveredLost, foundAirPods]), []);
  assert.deepEqual(findMatches(lostEarbuds, [lostEarbuds, recoveredFound]), []);
});
