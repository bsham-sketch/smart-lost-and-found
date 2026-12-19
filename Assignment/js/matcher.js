import { pairKey } from "./pairing.js";

// Matching stays deterministic and local: these small concept groups make
// useful suggestions without sending personal reports to a remote service.
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "by", "for", "from",
  "found", "i", "in", "is", "it", "its", "lost", "my", "near", "of", "on",
  "or", "the", "this", "to", "was", "with", "were", "around", "last"
]);

const CONCEPT_GROUPS = {
  earbud: ["earbud", "earbuds", "airpod", "airpods", "earphone", "earphones", "buds"],
  apple: ["apple", "airpod", "airpods", "iphone", "ipad", "macbook"],
  headphones: ["headphone", "headphones", "headset", "headsets"],
  bag: ["bag", "bags", "backpack", "rucksack", "tote", "satchel", "handbag", "purse", "shoulderbag"],
  bottle: ["bottle", "flask", "tumbler", "thermos"],
  key: ["key", "keys", "keychain", "fob"],
  card: ["card", "id", "badge", "pass", "wallet"],
  book: ["book", "textbook", "notebook", "journal", "diary"],
  computer: ["laptop", "computer", "notebook", "macbook"],
  phone: ["phone", "mobile", "cellphone", "iphone"],
  camera: ["camera", "cameras", "polaroid", "polaroids"],
  clothing: ["jacket", "coat", "hoodie", "sweater", "shirt", "scarf"],
  glasses: ["glasses", "spectacles", "sunglasses", "eyewear"],
  jewelry: ["ring", "bracelet", "necklace", "earring", "watch"],
  umbrella: ["umbrella", "brolly"],
  charger: ["charger", "cable", "adapter", "cord"],
  sports: ["ball", "racket", "sports", "gym", "equipment"],
  footwear: ["shoe", "shoes", "sneaker", "sneakers", "trainer", "trainers", "boot", "boots"]
};

const COLOUR_GROUPS = {
  black: ["black", "dark", "charcoal", "midnight"],
  grey: ["grey", "gray", "silver", "slate"],
  white: ["white", "ivory", "cream"],
  blue: ["blue", "navy", "azure", "teal"],
  red: ["red", "crimson", "maroon", "burgundy"],
  green: ["green", "olive", "mint"],
  brown: ["brown", "tan", "beige", "camel"],
  pink: ["pink", "rose", "magenta"],
  purple: ["purple", "violet", "lilac"],
  yellow: ["yellow", "gold", "amber"]
};

const LOCATION_GROUPS = {
  cafeteria: ["cafeteria", "canteen", "cafe", "mess", "dining", "foodcourt"],
  library: ["library", "study", "readingroom", "stacks"],
  gym: ["gym", "fitness", "sportscentre", "workout"],
  parking: ["parking", "carpark", "garage", "lot"],
  bus: ["bus", "station", "busstop", "transit"],
  classroom: ["classroom", "lecture", "lab", "class", "hall"],
  restroom: ["restroom", "bathroom", "toilet", "washroom"]
};

const makeLookup = (groups) => {
  const lookup = new Map();
  for (const [concept, terms] of Object.entries(groups)) {
    for (const term of terms) {
      const key = stem(normalizeWord(term));
      if (!lookup.has(key)) lookup.set(key, new Set());
      lookup.get(key).add(concept);
    }
  }
  return lookup;
};

const CONCEPT_LOOKUP = makeLookup(CONCEPT_GROUPS);
const COLOUR_LOOKUP = makeLookup(COLOUR_GROUPS);
const LOCATION_LOOKUP = makeLookup(LOCATION_GROUPS);

function normalizeWord(word) {
  return word.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function stem(word) {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && /(ches|shes|xes|zes|sses)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .map(stem);
}

function getConcepts(value, lookup) {
  const concepts = new Set();
  for (const word of normalizeText(value)) {
    const matches = lookup.get(word) || lookup.get(stem(word));
    if (matches) for (const concept of matches) concepts.add(concept);
  }
  return concepts;
}

function getItemText(item) {
  return [item.title, item.description, item.category].filter(Boolean).join(" ");
}

function setSimilarity(left, right) {
  const intersection = [...left].filter((value) => right.has(value));
  if (!intersection.length) return { score: 0, overlap: [] };
  const unionSize = new Set([...left, ...right]).size;
  const overlapCoefficient = intersection.length / Math.min(left.size, right.size);
  return {
    score: 0.6 * overlapCoefficient + 0.4 * (intersection.length / unionSize),
    overlap: intersection
  };
}

function dateSimilarity(lostDate, foundDate) {
  if (!lostDate || !foundDate) return 0.5;
  const lost = new Date(`${lostDate}T00:00:00Z`).getTime();
  const found = new Date(`${foundDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(lost) || !Number.isFinite(found) || found < lost) return 0;
  return Math.max(0, 1 - (found - lost) / (30 * 24 * 60 * 60 * 1000));
}

function compareGroup(left, right, lookup) {
  const a = getConcepts(left, lookup);
  const b = getConcepts(right, lookup);
  if (!a.size || !b.size) return { score: 0.5, shared: [] };
  const shared = [...a].filter((concept) => b.has(concept));
  return { score: shared.length ? 1 : 0, shared };
}

function pretty(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Score a lost/found pair from 0 to 99 and explain the strongest evidence.
 * The date component is directional: a found date before the loss is invalid.
 */
export function scoreMatch(first, second) {
  const lost = first.type === "lost" ? first : second;
  const found = first.type === "found" ? first : second;
  if (!lost || !found || lost.type !== "lost" || found.type !== "found") return { pct: 0, reasons: [] };
  if (lost.status === "recovered" || found.status === "recovered") return { pct: 0, reasons: [] };

  const itemSimilarity = setSimilarity(
    getConcepts(getItemText(lost), CONCEPT_LOOKUP),
    getConcepts(getItemText(found), CONCEPT_LOOKUP)
  );
  if (!itemSimilarity.overlap.length) return { pct: 0, reasons: [] };

  const sameCategory = normalizeText(lost.category).join(" ") === normalizeText(found.category).join(" ");
  const colour = compareGroup(getItemText(lost), getItemText(found), COLOUR_LOOKUP);
  const location = compareGroup(lost.location, found.location, LOCATION_LOOKUP);
  const dates = dateSimilarity(lost.date, found.date);
  const categoryScore = sameCategory ? 1 : 0;
  let score = (
    itemSimilarity.score * 0.5 +
    categoryScore * 0.15 +
    colour.score * 0.15 +
    location.score * 0.1 +
    dates * 0.1
  ) * 100;
  if (!sameCategory) score *= 0.65;

  const reasons = [`Similar item: ${itemSimilarity.overlap.map(pretty).join(", ")}`];
  if (colour.shared.length) reasons.push(`Colour: ${colour.shared.map(pretty).join(", ")}`);
  if (location.shared.length) reasons.push("Same area");
  if (dates >= 0.65) reasons.push("Dates are close");
  return { pct: Math.min(99, Math.round(score)), reasons };
}

export function findMatches(item, items, minimum = 40, rejectedPairKeys = new Set()) {
  if (item.status === "recovered") return [];
  return items
    .filter((candidate) =>
      candidate.id !== item.id &&
      candidate.status !== "recovered" &&
      candidate.type !== item.type &&
      !rejectedPairKeys.has(pairKey(item.id, candidate.id))
    )
    .map((candidate) => ({ item: candidate, ...scoreMatch(item, candidate) }))
    .filter((match) => match.pct >= minimum)
    .sort((a, b) => b.pct - a.pct || b.item.createdAt.localeCompare(a.item.createdAt));
}
