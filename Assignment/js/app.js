import { findMatches } from "./matcher.js";
import { markItemRecovered, markPairRecovered, pairKey, undoRecovery } from "./pairing.js";
import {
  clearStoredData,
  readAppState,
  readTheme,
  StorageError,
  writeAppState,
  writeTheme
} from "./storage.js";
import { RECOVERED_RETENTION_DAYS, RECOVERED_RETENTION_MS, reconcileRecoveredItems } from "./lifecycle.js";

const DEMO_ITEMS = [
  {
    id: "demo-lost-earbuds",
    type: "lost",
    title: "Lost black Apple earbuds",
    category: "Electronics",
    description: "Small black AirPods case with Apple earbuds inside.",
    date: "2026-12-17",
    location: "Cafeteria, near the window seats",
    contact: "maya.chen@example.edu",
    image: "images/earbuds.jpg",
    status: "active",
    createdAt: "2026-12-18T09:30:00.000Z"
  },
  {
    id: "demo-found-airpods",
    type: "found",
    title: "Found black AirPods near the cafeteria",
    category: "Electronics",
    description: "Black Apple earbuds in a compact case, turned in after lunch.",
    date: "2026-12-18",
    location: "Canteen, by the west entrance",
    contact: "found-items@example.edu",
    image: "images/earbuds-case.jpg",
    status: "active",
    createdAt: "2026-12-18T11:10:00.000Z"
  },
  {
    id: "demo-found-scarf",
    type: "found",
    title: "Navy wool scarf",
    category: "Clothing",
    description: "A soft knitted scarf left folded on a chair.",
    date: "2026-12-16",
    location: "Central library",
    contact: "library.desk@example.edu",
    image: "images/scarf.jpg",
    status: "active",
    createdAt: "2026-12-17T15:40:00.000Z"
  },
  {
    id: "demo-lost-bottle",
    type: "lost",
    title: "Silver water bottle",
    category: "Accessories",
    description: "Tall steel bottle with a small mountain sticker.",
    date: "2026-12-15",
    location: "Fitness centre",
    contact: "alex.rivera@example.edu",
    image: "images/water-bottle.jpg",
    status: "active",
    createdAt: "2026-12-16T08:05:00.000Z"
  },
  {
    id: "demo-lost-red-sneakers",
    type: "lost",
    title: "Lost red running shoes",
    category: "Clothing",
    description: "Bright red trainers, size 8, with white soles.",
    date: "2026-12-18",
    location: "Gym entrance",
    contact: "jordan.lee@example.edu",
    image: "images/red-sneakers.jpg",
    status: "active",
    createdAt: "2026-12-19T10:20:00.000Z"
  },
  {
    id: "demo-found-red-sneaker",
    type: "found",
    title: "Found a red sneaker",
    category: "Clothing",
    description: "Single red running shoe with a white sole, left by the lockers.",
    date: "2026-12-18",
    location: "Campus gym",
    contact: "gym.desk@example.edu",
    image: "images/second-sneaker.jpg",
    status: "active",
    createdAt: "2026-12-19T10:10:00.000Z"
  },
  {
    id: "demo-found-watch",
    type: "found",
    title: "Found a silver wristwatch",
    category: "Accessories",
    description: "Minimal silver watch with a round face and metal strap.",
    date: "2026-12-19",
    location: "Lecture hall B",
    contact: "campus.security@example.edu",
    image: "images/watch.jpg",
    status: "active",
    createdAt: "2026-12-19T09:45:00.000Z"
  },
  {
    id: "demo-lost-silver-wristwatch",
    type: "lost",
    title: "Lost silver wristwatch",
    category: "Accessories",
    description: "Minimal silver watch with a metal strap.",
    date: "2026-12-18",
    location: "Lecture hall",
    contact: "watch.owner@example.edu",
    image: "images/lost-wristwatch.jpg",
    status: "active",
    createdAt: "2026-12-19T11:30:00.000Z"
  },
  {
    id: "demo-lost-camera",
    type: "lost",
    title: "Missing compact camera",
    category: "Electronics",
    description: "Small black camera with a wrist strap. Last used for a class project.",
    date: "2026-12-18",
    location: "Arts building",
    contact: "sam.patel@example.edu",
    image: "images/camera.jpg",
    status: "active",
    createdAt: "2026-12-19T09:15:00.000Z"
  },
  {
    id: "demo-found-camera",
    type: "found",
    title: "Found a compact camera",
    category: "Electronics",
    description: "Black Polaroid-style camera, turned in after class.",
    date: "2026-12-19",
    location: "Arts building",
    contact: "arts.office@example.edu",
    image: "images/found-camera.jpg",
    status: "active",
    createdAt: "2026-12-19T11:45:00.000Z"
  },
  {
    id: "demo-found-sunglasses",
    type: "found",
    title: "Found black sunglasses",
    category: "Accessories",
    description: "Black-framed sunglasses in a hard case.",
    date: "2026-12-18",
    location: "Courtyard benches",
    contact: "welcome.desk@example.edu",
    image: "images/sunglasses.jpg",
    status: "active",
    createdAt: "2026-12-19T08:55:00.000Z"
  },
  {
    id: "demo-lost-black-sunglasses",
    type: "lost",
    title: "Lost black sunglasses",
    category: "Accessories",
    description: "Black-framed sunglasses in a hard case.",
    date: "2026-12-17",
    location: "Courtyard",
    contact: "sunglasses.owner@example.edu",
    image: "images/lost-sunglasses.jpg",
    status: "active",
    createdAt: "2026-12-19T11:15:00.000Z"
  },
  {
    id: "demo-lost-leather-bag",
    type: "lost",
    title: "Lost leather shoulder bag",
    category: "Bags",
    description: "Small leather handbag with a notebook inside.",
    date: "2026-12-17",
    location: "Central library",
    contact: "riley.morgan@example.edu",
    image: "images/leather-bag.jpg",
    status: "active",
    createdAt: "2026-12-19T08:30:00.000Z"
  },
  {
    id: "demo-found-tote",
    type: "found",
    title: "Found a leather shoulder bag",
    category: "Bags",
    description: "Leather tote left beside the study tables.",
    date: "2026-12-18",
    location: "Library reading room",
    contact: "library.desk@example.edu",
    image: "images/tote-bag.jpg",
    status: "active",
    createdAt: "2026-12-19T08:10:00.000Z"
  },
  {
    id: "demo-found-headphones",
    type: "found",
    title: "Found over-ear headphones",
    category: "Electronics",
    description: "Black padded headphones with a coiled cable.",
    date: "2026-12-18",
    location: "Media lab",
    contact: "it.help@example.edu",
    image: "images/headphones.jpg",
    status: "active",
    createdAt: "2026-12-19T07:45:00.000Z"
  },
  {
    id: "demo-lost-scarf",
    type: "lost",
    title: "Lost wool scarf",
    category: "Clothing",
    description: "Soft knitted scarf with a short fringe and a tiny stitched label.",
    date: "2026-12-15",
    location: "Central library",
    contact: "scarf.owner@example.edu",
    image: "images/lost-scarf.jpg",
    status: "active",
    createdAt: "2026-12-20T08:00:00.000Z"
  },
  {
    id: "demo-lost-backpack",
    type: "lost",
    title: "Lost campus backpack",
    category: "Bags",
    description: "Daypack with a padded laptop sleeve and a small stitched logo.",
    date: "2026-12-17",
    location: "Library reading room",
    contact: "backpack.owner@example.edu",
    image: "images/lost-backpack.jpg",
    status: "active",
    createdAt: "2026-12-20T08:10:00.000Z"
  },
  {
    id: "demo-lost-headphones",
    type: "lost",
    title: "Lost over-ear headphones",
    category: "Electronics",
    description: "Black padded headset with a coiled cable.",
    date: "2026-12-17",
    location: "Media lab",
    contact: "headphones.owner@example.edu",
    image: "images/lost-headphones.jpg",
    status: "active",
    createdAt: "2026-12-20T08:20:00.000Z"
  },
  {
    id: "demo-lost-umbrella",
    type: "lost",
    title: "Lost black folding umbrella",
    category: "Other",
    description: "Compact umbrella with a hooked handle and a wrist strap.",
    date: "2026-12-19",
    location: "Lecture hall",
    contact: "umbrella.owner@example.edu",
    image: "images/lost-umbrella.jpg",
    status: "active",
    createdAt: "2026-12-20T08:30:00.000Z"
  },
  {
    id: "demo-lost-notebook",
    type: "lost",
    title: "Lost spiral notebook",
    category: "Books & notes",
    description: "White spiral notebook with lecture notes inside.",
    date: "2026-12-19",
    location: "Lecture hall",
    contact: "notebook.owner@example.edu",
    image: "images/lost-notebook.jpg",
    status: "active",
    createdAt: "2026-12-20T08:40:00.000Z"
  }
];

const lostGrid = document.querySelector("#lost-grid");
const lostEmptyState = document.querySelector("#lost-empty-state");
const count = document.querySelector("#board-count");
const recoveredGrid = document.querySelector("#recovered-grid");
const recoveredEmptyState = document.querySelector("#recovered-empty-state");
const recoveredCount = document.querySelector("#recovered-count");
const lostTab = document.querySelector("#lost-tab");
const recoveredTab = document.querySelector("#recovered-tab");
const lostPanel = document.querySelector("#lost-panel");
const recoveredPanel = document.querySelector("#recovered-panel");
const lostTabCount = document.querySelector("#lost-count");
const recoveredTabCount = document.querySelector("#recovered-tab-count");
const dialog = document.querySelector("#report-dialog");
const detailsDialog = document.querySelector("#details-dialog");
const form = document.querySelector("#report-form");
const imageInput = document.querySelector("#image-input");
const imagePreview = document.querySelector("#image-preview");
const toast = document.querySelector("#toast");
const template = document.querySelector("#item-card-template");
const filters = {
  search: document.querySelector("#search-input"),
  category: document.querySelector("#category-filter")
};
let store = { items: [], matches: [], rejectedPairs: [], recoveredPairs: [] };
let toastTimer;
let previewUrl = "";
let detailsReturnScrollY = 0;
let recoveredCleanupTimer;
let resetConfirmTimer;
let selectedBoardTab = "lost";
const recoveryConfirmTimers = new WeakMap();
const pairConfirmTimers = new WeakMap();
let openCardId = null;

function createId() {
  return globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3600);
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function escapeText(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
}

function clearErrors() {
  form.querySelectorAll(".field-error").forEach((node) => { node.textContent = ""; });
  form.querySelectorAll("[aria-invalid='true']").forEach((node) => node.removeAttribute("aria-invalid"));
  document.querySelector("#form-feedback").textContent = "";
}

function setError(name, message) {
  const field = form.elements.namedItem(name);
  const error = form.querySelector(`[data-error="${name}"]`);
  if (field && field.setAttribute) field.setAttribute("aria-invalid", "true");
  if (error) error.textContent = message;
}

function visibleItems() {
  const query = filters.search.value.trim().toLocaleLowerCase();
  return [...store.items]
    .filter((item) => filters.category.value === "all" || item.category === filters.category.value)
    .filter((item) => !query || [item.title, item.description, item.location, item.category].join(" ").toLocaleLowerCase().includes(query))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function displayTitle(item) {
  if (item.status !== "recovered") return item.title;
  const title = item.title.replace(/^(?:lost|missing|found|recovered)\b[\s:–-]*/i, "").trim();
  return `Recovered ${title || item.title}`;
}

function makeMatchCard(match, item) {
  const section = document.createElement("article");
  section.className = "match-result";
  const image = match.item.image
    ? `<img class="match-thumb" src="${escapeText(match.item.image)}" alt="" width="720" height="520">`
    : `<span class="match-thumb match-thumb-placeholder" aria-hidden="true">⌁</span>`;
  const reasons = match.reasons.map((reason) => `<span class="reason-chip">${escapeText(reason)}</span>`).join("");
  section.innerHTML = `
    <div class="match-result-heading">
      ${image}
      <div class="match-title-wrap">
        <span class="match-kind">${match.item.type === "lost" ? "Lost" : "Found"} · ${escapeText(formatDate(match.item.date))}</span>
        <h4>${escapeText(match.item.title)}</h4>
        <p>⌖ ${escapeText(match.item.location)}</p>
      </div>
      <strong class="match-percent">${match.pct}%</strong>
    </div>
    <div class="match-meter" role="progressbar" aria-label="Match confidence" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${match.pct}">
      <span style="--match-width:${match.pct}%"></span>
    </div>
    <div class="reason-list">${reasons}</div>
    ${match.item.contact ? `<p class="match-contact"><span>Reach out</span> <a href="${contactHref(match.item.contact)}">${escapeText(match.item.contact)}</a></p>` : `<p class="match-contact">No contact details shared</p>`}
    <div class="match-actions">
      <button class="pair-confirm-button" type="button" data-match-id="${escapeText(match.item.id)}" data-match-pct="${match.pct}">
        ${item.type === "lost" ? "This is mine" : "This is the owner"}
      </button>
      <button class="pair-dismiss-button" type="button" data-match-id="${escapeText(match.item.id)}">Not a match</button>
    </div>
  `;
  return section;
}

function contactHref(contact) {
  const value = String(contact).trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `mailto:${encodeURIComponent(value).replace(/%40/i, "@")}`;
  if (/^\+?[\d\s().-]{7,}$/.test(value)) return `tel:${value.replace(/[^\d+]/g, "")}`;
  return `mailto:${encodeURIComponent(value)}`;
}

function renderCard(item, matches) {
  const fragment = template.content.cloneNode(true);
  const card = fragment.querySelector(".item-card");
  card.dataset.id = item.id;
  card.classList.add(`is-${item.type}`);
  const isOpen = openCardId === item.id;
  card.classList.toggle("is-open", isOpen);
  const isRecovered = item.status === "recovered";
  if (isRecovered) card.classList.add("is-recovered");
  const imageButton = card.querySelector(".card-image-button");
  const title = displayTitle(item);
  imageButton.setAttribute("aria-label", `View details for ${title}`);
  if (item.image) {
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = `Photo of ${title}`;
    image.width = 720;
    image.height = 520;
    image.loading = "lazy";
    imageButton.append(image);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "photo-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = item.type === "lost" ? "↗" : "⌁";
    imageButton.append(placeholder);
  }
  card.querySelector(".item-kind").textContent = isRecovered
    ? "Recovered"
    : item.type === "lost" && matches.length
      ? "Found here"
      : item.type === "lost" ? "Lost" : "Found";
  card.querySelector(".item-date").textContent = formatDate(isRecovered ? (item.recoveredAt?.slice(0, 10) || item.date) : item.date);
  card.querySelector(".category-pill").textContent = item.category;
  const titleButton = card.querySelector(".card-title-button");
  titleButton.textContent = title;
  card.querySelector(".item-description").textContent = item.description;
  card.querySelector(".location-text").textContent = item.location;

  const matchButton = card.querySelector(".matches-toggle");
  const matchPanel = card.querySelector(".card-matches");
  const matchPanelId = `match-panel-${String(item.id).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const matchHeadingId = `${matchPanelId}-heading`;
  matchPanel.id = matchPanelId;
  matchPanel.hidden = !isOpen;
  matchPanel.setAttribute("aria-labelledby", matchHeadingId);
  matchButton.textContent = isRecovered
    ? "Recovered"
    : matches.length
      ? `${matches.length} possible ${matches.length === 1 ? "match" : "matches"}`
      : "No matches yet";
  matchButton.disabled = isRecovered || matches.length === 0;
  matchButton.setAttribute("aria-controls", matchPanelId);
  matchButton.setAttribute("aria-expanded", String(isOpen));
  matchButton.classList.toggle("is-recovered-status", isRecovered);
  matchButton.classList.toggle("is-no-match", !isRecovered && matches.length === 0);
  matchButton.setAttribute("aria-label", isRecovered
    ? `Recovered item: ${title}`
    : matches.length
      ? `${isOpen ? "Hide" : "Show"} possible ${item.type === "lost" ? "finds" : "owners"} for ${item.title}`
      : matchButton.textContent);
  const matchHeader = document.createElement("div");
  matchHeader.className = "match-view-header";
  const backButton = document.createElement("button");
  backButton.className = "match-back-button";
  backButton.type = "button";
  backButton.setAttribute("aria-label", "Back to item card");
  backButton.textContent = "← Back";
  const closeButton = document.createElement("button");
  closeButton.className = "match-close-button";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", `Close possible ${item.type === "lost" ? "finds" : "owners"}`);
  closeButton.textContent = "×";
  const matchHeading = document.createElement("h3");
  matchHeading.className = "match-panel-title";
  matchHeading.id = matchHeadingId;
  matchHeading.textContent = item.type === "lost" ? "Possible finds" : "Possible owners";
  matchHeader.append(backButton, matchHeading, closeButton);
  const matchList = document.createElement("div");
  matchList.className = "match-list";
  matches.forEach((match) => matchList.append(makeMatchCard(match, item)));
  matchPanel.append(matchHeader, matchList);
  const recover = card.querySelector(".recover-button");
  recover.hidden = isRecovered;
  recover.textContent = "Mark recovered";
  recover.disabled = isRecovered;
  recover.setAttribute("aria-label", `${recover.textContent}: ${item.title}`);
  const undo = card.querySelector(".undo-button");
  undo.hidden = !isRecovered;
  undo.setAttribute("aria-label", `Undo recovery for ${item.title}`);
  const reunionSummary = card.querySelector(".reunion-summary");
  if (isRecovered) {
    const partner = item.matchedWith && store.items.find((entry) => entry.id === item.matchedWith);
    const badge = reunionSummary.querySelector(".reunion-badge");
    const description = reunionSummary.querySelector(".reunion-description");
    const recoveredDate = formatDate((item.recoveredAt?.slice(0, 10) || item.date));
    if (partner && Number.isFinite(item.matchedPct)) {
      badge.textContent = `Reunited · ${item.matchedPct}% match`;
      description.textContent = `Reunited with '${partner.title}' on ${recoveredDate}`;
    } else {
      badge.textContent = "Recovered";
      description.textContent = `Marked recovered on ${recoveredDate}`;
    }
    reunionSummary.hidden = false;
  }
  return fragment;
}

function showItemDetails(item) {
  detailsReturnScrollY = window.scrollY;
  const imageFrame = document.querySelector("#details-image-frame");
  imageFrame.replaceChildren();
  if (item.image) {
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = `Full photo of ${displayTitle(item)}`;
    image.width = 720;
    image.height = 520;
    imageFrame.append(image);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "details-image-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = item.type === "lost" ? "↗" : "⌁";
    imageFrame.append(placeholder);
  }
  const type = document.querySelector("#details-type");
  type.textContent = item.type === "lost" ? "Lost item" : "Found item";
  type.dataset.type = item.type;
  document.querySelector("#details-status").textContent = item.status === "recovered" ? "Recovered" : "Still looking";
  document.querySelector("#details-title").textContent = displayTitle(item);
  document.querySelector("#details-category").textContent = item.category;
  document.querySelector("#details-description").textContent = item.description;
  document.querySelector("#details-date-label").textContent = item.status === "recovered" ? "Recovered on" : "Date";
  document.querySelector("#details-date").textContent = formatDate(item.status === "recovered" ? (item.recoveredAt?.slice(0, 10) || item.date) : item.date);
  document.querySelector("#details-location").textContent = item.location;

  const contact = document.querySelector("#details-contact");
  contact.replaceChildren();
  if (item.contact) {
    const link = document.createElement("a");
    link.href = contactHref(item.contact);
    link.textContent = item.contact;
    contact.append(link);
  } else {
    contact.textContent = "Not provided";
  }
  detailsDialog.showModal();
  document.querySelector("#details-close").focus({ preventScroll: true });
}

function findRenderedCard(itemId) {
  return [...document.querySelectorAll(".item-card")].find((card) => card.dataset.id === itemId) || null;
}

function openMatchView(itemId) {
  openCardId = itemId;
  render();
  findRenderedCard(itemId)?.querySelector(".match-back-button")?.focus({ preventScroll: true });
}

function closeMatchView(returnFocus = true) {
  if (!openCardId) return;
  const closedCardId = openCardId;
  openCardId = null;
  render();
  if (returnFocus) {
    findRenderedCard(closedCardId)?.querySelector(".matches-toggle")?.focus({ preventScroll: true });
  }
}

function deriveStore(nextStore) {
  const rejectedPairKeys = new Set(nextStore.rejectedPairs.map(({ lostId, foundId }) => pairKey(lostId, foundId)));
  const matches = [];
  for (const lostItem of nextStore.items.filter((item) => item.type === "lost")) {
    for (const match of findMatches(lostItem, nextStore.items, 40, rejectedPairKeys)) {
      matches.push({ lostId: lostItem.id, foundId: match.item.id, pct: match.pct, reasons: match.reasons });
    }
  }
  const recoveredPairs = nextStore.items
    .filter((item) => item.type === "lost" && item.status === "recovered" && item.matchedWith)
    .flatMap((lostItem) => {
      const foundItem = nextStore.items.find((item) =>
        item.id === lostItem.matchedWith &&
        item.type === "found" &&
        item.status === "recovered" &&
        item.matchedWith === lostItem.id
      );
      return foundItem ? [{
        lostId: lostItem.id,
        foundId: foundItem.id,
        recoveredAt: lostItem.recoveredAt,
        matchedPct: lostItem.matchedPct
      }] : [];
    });
  return { ...nextStore, matches, recoveredPairs };
}

function render() {
  const shown = visibleItems();
  store = deriveStore(store);
  if (openCardId) {
    const openItem = store.items.find((item) => item.id === openCardId);
    if (!openItem || openItem.status === "recovered" || !shown.some((item) => item.id === openCardId)) {
      openCardId = null;
    }
  }
  const lostShown = shown.filter((item) => item.status !== "recovered" && item.type === "lost");
  const recoveredShown = shown
    .filter((item) => item.status === "recovered")
    .sort((a, b) => Date.parse(b.recoveredAt || b.date) - Date.parse(a.recoveredAt || a.date));
  const matchesById = new Map(store.items.map((item) => [item.id, []]));
  for (const match of store.matches) {
    const lostItem = store.items.find((item) => item.id === match.lostId);
    const foundItem = store.items.find((item) => item.id === match.foundId);
    if (!lostItem || !foundItem) continue;
    matchesById.get(lostItem.id).push({ item: foundItem, pct: match.pct, reasons: match.reasons });
    matchesById.get(foundItem.id).push({ item: lostItem, pct: match.pct, reasons: match.reasons });
  }
  for (const matches of matchesById.values()) {
    matches.sort((a, b) => b.pct - a.pct || b.item.createdAt.localeCompare(a.item.createdAt));
  }
  lostGrid.replaceChildren(...lostShown.map((item) => renderCard(item, matchesById.get(item.id) || [])));
  recoveredGrid.replaceChildren(...recoveredShown.map((item) => renderCard(item, matchesById.get(item.id) || [])));
  lostTabCount.textContent = String(lostShown.length);
  recoveredTabCount.textContent = String(recoveredShown.length);
  lostTab.setAttribute("aria-label", `Lost, ${lostShown.length} items`);
  recoveredTab.setAttribute("aria-label", `Recovered, ${recoveredShown.length} items`);
  recoveredCount.textContent = `${recoveredShown.length} ${recoveredShown.length === 1 ? "item" : "items"}`;
  lostGrid.hidden = lostShown.length === 0;
  lostEmptyState.hidden = lostShown.length > 0;
  recoveredGrid.hidden = recoveredShown.length === 0;
  recoveredEmptyState.hidden = recoveredShown.length > 0;
  selectBoardTab(selectedBoardTab);
}

function selectBoardTab(tab, focus = false) {
  if (tab === "found") tab = "lost";
  if (tab !== selectedBoardTab && openCardId) {
    const openCard = findRenderedCard(openCardId);
    if (openCard) {
      openCard.classList.remove("is-open");
      openCard.querySelector(".card-matches").hidden = true;
      const matchButton = openCard.querySelector(".matches-toggle");
      matchButton.setAttribute("aria-expanded", "false");
      const item = store.items.find((entry) => entry.id === openCardId);
      if (item) {
        matchButton.setAttribute("aria-label", `Show possible ${item.type === "lost" ? "finds" : "owners"} for ${item.title}`);
      }
    }
    openCardId = null;
  }
  selectedBoardTab = tab;
  const tabs = { lost: lostTab, recovered: recoveredTab };
  const panels = { lost: lostPanel, recovered: recoveredPanel };
  Object.entries(tabs).forEach(([name, button]) => {
    const selected = name === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
    panels[name].hidden = !selected;
  });
  const visibleCount = Number(tabs[tab].querySelector(".board-tab-count").textContent);
  const label = tab === "lost" ? "lost item" : "recovered item";
  count.textContent = `${visibleCount} ${label}${visibleCount === 1 ? "" : "s"}`;
  if (focus) tabs[tab].focus();
}

function resetRecoveryButton(button, title) {
  const timer = recoveryConfirmTimers.get(button);
  if (timer) window.clearTimeout(timer);
  recoveryConfirmTimers.delete(button);
  button.removeAttribute("data-confirming");
  button.classList.remove("is-confirming");
  button.textContent = "Mark recovered";
  button.setAttribute("aria-label", `Mark recovered: ${title}`);
}

function requestRecoveryConfirmation(button, title) {
  button.dataset.confirming = "true";
  button.classList.add("is-confirming");
  button.textContent = "Tap again to confirm";
  button.setAttribute("aria-label", `Tap again to confirm recovery of ${title}`);
  const timer = window.setTimeout(() => {
    if (button.isConnected) resetRecoveryButton(button, title);
  }, 3000);
  recoveryConfirmTimers.set(button, timer);
}

function resetPairConfirmation(button, label) {
  const timer = pairConfirmTimers.get(button);
  if (timer) window.clearTimeout(timer);
  pairConfirmTimers.delete(button);
  button.removeAttribute("data-confirming");
  button.textContent = label;
}

function requestPairConfirmation(button, label) {
  button.dataset.confirming = "true";
  button.textContent = "Tap again to confirm";
  const timer = window.setTimeout(() => {
    if (button.isConnected) resetPairConfirmation(button, label);
  }, 3000);
  pairConfirmTimers.set(button, timer);
}

function dismissPair(itemId, matchedItemId) {
  const item = store.items.find((entry) => entry.id === itemId);
  const matchedItem = store.items.find((entry) => entry.id === matchedItemId);
  if (!item || !matchedItem) return;
  const lostId = item.type === "lost" ? item.id : matchedItem.id;
  const foundId = item.type === "found" ? item.id : matchedItem.id;
  const rejectedPairs = [...store.rejectedPairs];
  if (!rejectedPairs.some((pair) => pairKey(pair.lostId, pair.foundId) === pairKey(lostId, foundId))) {
    rejectedPairs.push({ lostId, foundId });
  }
  const nextStore = deriveStore({ ...store, rejectedPairs });
  const remaining = nextStore.matches.filter((pair) =>
    item.type === "lost" ? pair.lostId === itemId : pair.foundId === itemId
  );
  const closePanel = openCardId === itemId && remaining.length === 0;
  const previouslyOpen = openCardId;
  if (closePanel) openCardId = null;
  if (!saveStore(nextStore, null)) {
    openCardId = previouslyOpen;
    render();
    return;
  }
  const card = findRenderedCard(itemId);
  if (closePanel) {
    card?.querySelector(".matches-toggle")?.focus({ preventScroll: true });
  } else if (openCardId === itemId) {
    card?.querySelector(".pair-confirm-button")?.focus({ preventScroll: true });
  }
}

function resetDemoData() {
  const link = document.querySelector("#reset-demo-data");
  const status = document.querySelector("#reset-feedback");
  if (link.dataset.confirming !== "true") {
    link.dataset.confirming = "true";
    link.textContent = "Tap again to reset";
    link.setAttribute("aria-label", "Tap again to reset demo data");
    status.textContent = "Tap again within 3 seconds to clear saved posts and reload the demo board.";
    window.clearTimeout(resetConfirmTimer);
    resetConfirmTimer = window.setTimeout(() => {
      link.removeAttribute("data-confirming");
      link.textContent = "Reset demo data";
      link.setAttribute("aria-label", "Reset demo data");
      status.textContent = "";
    }, 3000);
    return;
  }

  window.clearTimeout(resetConfirmTimer);
  try {
    clearStoredData();
    window.location.reload();
  } catch (error) {
    link.removeAttribute("data-confirming");
    link.textContent = "Reset demo data";
    link.setAttribute("aria-label", "Reset demo data");
    status.textContent = "";
    showToast(error instanceof StorageError ? error.message : "Saved posts could not be reset.");
  }
}

function scheduleRecoveredCleanup() {
  window.clearTimeout(recoveredCleanupTimer);
  const nextExpiry = store.items.reduce((soonest, item) => {
    if (item.status !== "recovered") return soonest;
    const recoveredAt = Date.parse(item.recoveredAt);
    return Number.isFinite(recoveredAt) ? Math.min(soonest, recoveredAt + RECOVERED_RETENTION_MS) : soonest;
  }, Infinity);
  if (!Number.isFinite(nextExpiry)) return;

  const delay = Math.min(Math.max(0, nextExpiry - Date.now() + 1), 2_147_000_000);
  recoveredCleanupTimer = window.setTimeout(() => {
    const result = reconcileRecoveredItems(store.items);
    if (result.changed) {
      saveNext(result.items, result.expiredCount ? "Expired recovered items were removed from this device." : null);
    } else {
      scheduleRecoveredCleanup();
    }
  }, delay);
}

function saveStore(nextStore, successMessage) {
  try {
    const preparedStore = deriveStore(nextStore);
    writeAppState(preparedStore);
    store = preparedStore;
    render();
    scheduleRecoveredCleanup();
    if (successMessage) showToast(successMessage);
    return true;
  } catch (error) {
    const message = error instanceof StorageError ? error.message : "Something went wrong while saving. Please try again.";
    showToast(message);
    return false;
  }
}

function saveNext(nextItems, successMessage) {
  return saveStore({ ...store, items: nextItems }, successMessage);
}

function showDialog() {
  clearErrors();
  form.reset();
  clearImagePreview();
  document.querySelector("#upload-label").textContent = "Choose a photo";
  const today = new Date();
  document.querySelector('[name="date"]').value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  dialog.showModal();
  form.elements.namedItem("title").focus();
}

function clearImagePreview() {
  imagePreview.hidden = true;
  imagePreview.replaceChildren();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = "";
}

function validateForm(data) {
  clearErrors();
  let valid = true;
  for (const [name, label] of [["title", "Add a short name for the item."], ["category", "Choose a category."], ["date", "Choose the date."], ["location", "Add a location."], ["description", "Add a few identifying details."]]) {
    if (!String(data.get(name) || "").trim()) {
      setError(name, label);
      valid = false;
    }
  }
  const chosenDate = data.get("date");
  if (chosenDate && Number.isNaN(new Date(`${chosenDate}T00:00:00`).getTime())) {
    setError("date", "Choose a valid date.");
    valid = false;
  }
  const file = imageInput.files[0];
  if (file && (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024)) {
    setError("image", "Choose an image smaller than 10 MB.");
    valid = false;
  }
  if (!valid) form.querySelector("[aria-invalid='true']")?.focus();
  return valid;
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const sourceUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(sourceUrl);
      const ratio = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Your browser could not prepare this image."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Your browser could not prepare this image."));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("This photo could not be read."));
        reader.readAsDataURL(blob);
      }, "image/jpeg", 0.7);
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("This image could not be opened."));
    };
    image.src = sourceUrl;
  });
}

async function submitReport(event) {
  event.preventDefault();
  const data = new FormData(form);
  if (!validateForm(data)) return;
  const feedback = document.querySelector("#form-feedback");
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  try {
    const file = imageInput.files[0];
    const image = file ? await resizeImage(file) : "";
    const item = {
      id: createId(),
      type: data.get("type"),
      title: String(data.get("title")).trim(),
      category: data.get("category"),
      description: String(data.get("description")).trim(),
      date: data.get("date"),
      location: String(data.get("location")).trim(),
      contact: String(data.get("contact") || "").trim(),
      image,
      status: "active",
      createdAt: new Date().toISOString()
    };
    selectBoardTab(item.type);
    const saved = saveNext([item, ...store.items], null);
    if (saved) {
      dialog.close();
      form.reset();
      clearImagePreview();
      showToast("Posted. We found possible matches!");
    }
  } catch (error) {
    feedback.textContent = error.message || "That photo could not be prepared. Please try another.";
  } finally {
    submitButton.disabled = false;
  }
}

function handleGridClick(event) {
  const card = event.target.closest(".item-card");
  if (!card) return;
  const item = store.items.find((entry) => entry.id === card.dataset.id);
  if (!item) return;
  if (event.target.closest(".card-image-button, .card-title-button")) {
    showItemDetails(item);
  } else if (event.target.closest(".match-back-button, .match-close-button")) {
    closeMatchView();
  } else if (event.target.closest(".matches-toggle")) {
    if (openCardId === item.id) closeMatchView();
    else openMatchView(item.id);
  } else if (event.target.closest(".pair-dismiss-button")) {
    dismissPair(item.id, event.target.closest(".pair-dismiss-button").dataset.matchId);
  } else if (event.target.closest(".pair-confirm-button")) {
    const button = event.target.closest(".pair-confirm-button");
    const matchedItem = store.items.find((entry) => entry.id === button.dataset.matchId);
    if (!matchedItem) {
      showToast("That suggested item is no longer available.");
      return;
    }
    const label = item.type === "lost" ? "This is mine" : "This is the owner";
    if (button.dataset.confirming !== "true") {
      requestPairConfirmation(button, label);
      return;
    }
    const timer = pairConfirmTimers.get(button);
    if (timer) window.clearTimeout(timer);
    pairConfirmTimers.delete(button);
    try {
      const lost = item.type === "lost" ? item : matchedItem;
      const found = item.type === "found" ? item : matchedItem;
      const nextItems = markPairRecovered(store.items, lost.id, found.id, new Date().toISOString(), Number(button.dataset.matchPct));
      const saved = saveNext(nextItems, "Marked as recovered");
      if (saved) selectBoardTab("recovered");
      else resetPairConfirmation(button, label);
    } catch (error) {
      resetPairConfirmation(button, label);
      showToast(error.message || "This pair could not be marked recovered.");
    }
  } else if (event.target.closest(".recover-button") && item.status !== "recovered") {
    const button = card.querySelector(".recover-button");
    if (button.dataset.confirming !== "true") {
      requestRecoveryConfirmation(button, item.title);
      return;
    }
    const timer = recoveryConfirmTimers.get(button);
    if (timer) window.clearTimeout(timer);
    recoveryConfirmTimers.delete(button);
    let saved = false;
    try {
      saved = saveNext(markItemRecovered(store.items, item.id, new Date().toISOString()), "Marked as recovered");
    } catch (error) {
      showToast(error.message || "This item could not be marked recovered.");
    }
    if (saved) selectBoardTab("recovered");
    else resetRecoveryButton(button, item.title);
  } else if (event.target.closest(".undo-button") && item.status === "recovered") {
    const restoresPair = Boolean(item.matchedWith && store.items.some((entry) => entry.id === item.matchedWith));
    try {
      const saved = saveNext(
        undoRecovery(store.items, item.id),
        restoresPair ? "Both items returned to Lost and Found." : "Item returned to its original tab."
      );
      if (saved) selectBoardTab(item.type);
    } catch (error) {
      showToast(error.message || "This item could not be restored.");
    }
  } else if (event.target.closest(".delete-button")) {
    card.querySelector(".delete-confirm").hidden = false;
    card.querySelector(".delete-button").hidden = true;
    card.querySelector(".delete-confirm-button").focus();
  } else if (event.target.closest(".delete-cancel")) {
    card.querySelector(".delete-confirm").hidden = true;
    card.querySelector(".delete-button").hidden = false;
    card.querySelector(".delete-button").focus();
  } else if (event.target.closest(".delete-confirm-button")) {
    saveNext(store.items.filter((entry) => entry.id !== item.id), "Note removed from the board.");
  } else if (!event.target.closest(".card-footer, .delete-confirm, .match-panel, a, button, input, select, textarea, label")) {
    showItemDetails(item);
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const button = document.querySelector("#theme-toggle");
  const dark = theme === "dark";
  button.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
  button.querySelector(".theme-icon").textContent = dark ? "☼" : "◐";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#111d2a" : "#dfe6ef";
  writeTheme(theme);
}

function start() {
  try {
    const savedState = readAppState();
    if (!savedState) {
      store = deriveStore({ ...store, items: DEMO_ITEMS });
      writeAppState(store);
    } else {
      const savedIds = new Set(savedState.items.map((item) => item.id));
      const demoById = new Map(DEMO_ITEMS.map((item) => [item.id, item]));
      const newDemoItems = DEMO_ITEMS.filter((item) => !savedIds.has(item.id));
      let updatedSavedItems = false;
      const refreshedItems = savedState.items.map((item) => {
        const demoItem = demoById.get(item.id);
        if (!demoItem || item.image === demoItem.image) return item;
        updatedSavedItems = true;
        return { ...item, image: demoItem.image };
      });
      const recovered = reconcileRecoveredItems([...refreshedItems, ...newDemoItems]);
      store = deriveStore({
        items: recovered.items,
        matches: savedState.matches,
        rejectedPairs: savedState.rejectedPairs,
        recoveredPairs: savedState.recoveredPairs
      });
      if (savedState.migrated || newDemoItems.length || updatedSavedItems || recovered.changed) {
        try {
          writeAppState(store);
        } catch (error) {
          showToast(error instanceof StorageError ? error.message : "New demo notes could not be added.");
        }
      }
    }
  } catch (error) {
    store = deriveStore({ ...store, items: DEMO_ITEMS });
    showToast(error instanceof StorageError ? error.message : "Saved items could not be loaded.");
  }
  const savedTheme = readTheme();
  const preferredTheme = savedTheme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = preferredTheme;
  const themeButton = document.querySelector("#theme-toggle");
  themeButton.setAttribute("aria-label", `Switch to ${preferredTheme === "dark" ? "light" : "dark"} mode`);
  themeButton.querySelector(".theme-icon").textContent = preferredTheme === "dark" ? "☼" : "◐";
  document.querySelector('meta[name="theme-color"]').content = preferredTheme === "dark" ? "#111d2a" : "#dfe6ef";
  document.querySelector("#recovered-retention-days").textContent = String(RECOVERED_RETENTION_DAYS);
  render();
  scheduleRecoveredCleanup();
}

document.querySelectorAll("#open-report, #intro-report, #empty-report").forEach((button) => button.addEventListener("click", showDialog));
document.querySelector(".close-dialog").addEventListener("click", () => dialog.close());
document.querySelector(".cancel-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#details-close").addEventListener("click", () => detailsDialog.close());
document.querySelector("#details-done").addEventListener("click", () => detailsDialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
detailsDialog.addEventListener("click", (event) => {
  if (event.target === detailsDialog) detailsDialog.close();
});
detailsDialog.addEventListener("close", () => {
  const rootStyle = document.documentElement.style;
  const previousBehavior = rootStyle.scrollBehavior;
  rootStyle.scrollBehavior = "auto";
  window.scrollTo(0, detailsReturnScrollY);
  rootStyle.scrollBehavior = previousBehavior;
});
form.addEventListener("submit", submitReport);
lostGrid.addEventListener("click", handleGridClick);
recoveredGrid.addEventListener("click", handleGridClick);
document.querySelector("#board-tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[role='tab']");
  if (tab) selectBoardTab(tab.dataset.boardTab);
});
document.querySelector("#board-tabs").addEventListener("keydown", (event) => {
  const tabOrder = ["lost", "recovered"];
  const currentIndex = tabOrder.indexOf(selectedBoardTab);
  const nextIndex = event.key === "ArrowRight" || event.key === "ArrowDown" ? (currentIndex + 1) % tabOrder.length
    : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (currentIndex + tabOrder.length - 1) % tabOrder.length
      : event.key === "Home" ? 0
        : event.key === "End" ? tabOrder.length - 1
          : -1;
  if (nextIndex >= 0) {
    event.preventDefault();
    selectBoardTab(tabOrder[nextIndex], true);
  }
});
document.querySelector("#reset-demo-data").addEventListener("click", (event) => {
  event.preventDefault();
  resetDemoData();
});
Object.values(filters).forEach((control) => control.addEventListener("input", render));
document.querySelector("#theme-toggle").addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});
imageInput.addEventListener("change", () => {
  clearImagePreview();
  const file = imageInput.files[0];
  document.querySelector("#upload-label").textContent = file ? file.name : "Choose a photo";
  if (file) {
    previewUrl = URL.createObjectURL(file);
    const image = document.createElement("img");
    image.src = previewUrl;
    image.alt = "Selected item preview";
    imagePreview.hidden = false;
    imagePreview.append(image);
  }
});
dialog.addEventListener("close", clearImagePreview);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && openCardId && !dialog.open && !detailsDialog.open) {
    event.preventDefault();
    closeMatchView();
    return;
  }
  if (event.key === "/" && !dialog.open && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    filters.search.focus();
  }
});

start();
