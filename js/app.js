import { findMatches } from "./matcher.js";
import { readItems, readTheme, StorageError, writeItems, writeTheme } from "./storage.js";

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
  }
];

const grid = document.querySelector("#board-grid");
const emptyState = document.querySelector("#empty-state");
const count = document.querySelector("#board-count");
const dialog = document.querySelector("#report-dialog");
const detailsDialog = document.querySelector("#details-dialog");
const form = document.querySelector("#report-form");
const imageInput = document.querySelector("#image-input");
const imagePreview = document.querySelector("#image-preview");
const toast = document.querySelector("#toast");
const template = document.querySelector("#item-card-template");
const filters = {
  search: document.querySelector("#search-input"),
  type: document.querySelector("#type-filter"),
  category: document.querySelector("#category-filter"),
  status: document.querySelector("#status-filter")
};
let items = [];
let toastTimer;
let previewUrl = "";
let detailsReturnScrollY = 0;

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
  return [...items]
    .filter((item) => filters.status.value === "all" || item.status === filters.status.value)
    .filter((item) => filters.type.value === "all" || item.type === filters.type.value)
    .filter((item) => filters.category.value === "all" || item.category === filters.category.value)
    .filter((item) => !query || [item.title, item.description, item.location, item.category].join(" ").toLocaleLowerCase().includes(query))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function makeMatchCard(match) {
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
  if (item.status === "recovered") card.classList.add("is-recovered");
  const photoWrap = card.querySelector(".card-photo-wrap");
  const imageButton = card.querySelector(".card-image-button");
  imageButton.setAttribute("aria-label", `View details for ${item.title}`);
  if (item.image) {
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = `Photo of ${item.title}`;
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
  card.querySelector(".item-kind").textContent = item.type === "lost" ? "Lost" : "Found";
  card.querySelector(".item-date").textContent = formatDate(item.date);
  card.querySelector(".category-pill").textContent = item.category;
  const titleButton = card.querySelector(".card-title-button");
  titleButton.textContent = item.title;
  card.querySelector(".item-description").textContent = item.description;
  card.querySelector(".location-text").textContent = item.location;

  const matchButton = card.querySelector(".matches-toggle");
  matchButton.textContent = matches.length
    ? `${matches.length} possible ${matches.length === 1 ? "match" : "matches"}`
    : "No possible matches yet";
  matchButton.disabled = matches.length === 0;
  matchButton.setAttribute("aria-label", matches.length ? `${matchButton.textContent}; show matches for ${item.title}` : matchButton.textContent);
  const panel = card.querySelector(".match-panel");
  matches.forEach((match) => panel.append(makeMatchCard(match)));
  if (matches.length) {
    const intro = document.createElement("p");
    intro.className = "match-panel-intro";
    intro.textContent = "These notes might belong together. Compare the details before reaching out.";
    panel.prepend(intro);
  }
  const recover = card.querySelector(".recover-button");
  recover.textContent = item.status === "recovered" ? "Recovered" : "Mark recovered";
  recover.disabled = item.status === "recovered";
  recover.setAttribute("aria-label", `${recover.textContent}: ${item.title}`);
  return fragment;
}

function showItemDetails(item) {
  detailsReturnScrollY = window.scrollY;
  const imageFrame = document.querySelector("#details-image-frame");
  imageFrame.replaceChildren();
  if (item.image) {
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = `Full photo of ${item.title}`;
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
  document.querySelector("#details-title").textContent = item.title;
  document.querySelector("#details-category").textContent = item.category;
  document.querySelector("#details-description").textContent = item.description;
  document.querySelector("#details-date").textContent = formatDate(item.date);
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

function render() {
  const shown = visibleItems();
  const matchesById = new Map(items.map((item) => [item.id, []]));
  for (const lostItem of items.filter((item) => item.type === "lost")) {
    for (const match of findMatches(lostItem, items)) {
      matchesById.get(lostItem.id).push(match);
      matchesById.get(match.item.id).push({ item: lostItem, pct: match.pct, reasons: match.reasons });
    }
  }
  for (const matches of matchesById.values()) {
    matches.sort((a, b) => b.pct - a.pct || b.item.createdAt.localeCompare(a.item.createdAt));
  }
  grid.replaceChildren(...shown.map((item) => renderCard(item, matchesById.get(item.id) || [])));
  emptyState.hidden = shown.length > 0;
  grid.hidden = shown.length === 0;
  const recoveredCount = items.filter((item) => item.status === "recovered").length;
  count.textContent = `${shown.length} ${shown.length === 1 ? "note" : "notes"}${recoveredCount && filters.status.value === "active" ? ` · ${recoveredCount} recovered` : ""}`;
}

function saveNext(nextItems, successMessage) {
  try {
    writeItems(nextItems);
    items = nextItems;
    render();
    if (successMessage) showToast(successMessage);
    return true;
  } catch (error) {
    const message = error instanceof StorageError ? error.message : "Something went wrong while saving. Please try again.";
    showToast(message);
    return false;
  }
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
    const saved = saveNext([item, ...items], null);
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
  const item = items.find((entry) => entry.id === card.dataset.id);
  if (!item) return;
  if (event.target.closest(".card-image-button, .card-title-button")) {
    showItemDetails(item);
  } else if (event.target.closest(".matches-toggle")) {
    const button = card.querySelector(".matches-toggle");
    const panel = card.querySelector(".match-panel");
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
  } else if (event.target.closest(".recover-button") && item.status !== "recovered") {
    saveNext(items.map((entry) => entry.id === item.id ? { ...entry, status: "recovered" } : entry), "Marked as recovered. Thanks for helping it find its way.");
  } else if (event.target.closest(".delete-button")) {
    card.querySelector(".delete-confirm").hidden = false;
    card.querySelector(".delete-button").hidden = true;
    card.querySelector(".delete-confirm-button").focus();
  } else if (event.target.closest(".delete-cancel")) {
    card.querySelector(".delete-confirm").hidden = true;
    card.querySelector(".delete-button").hidden = false;
    card.querySelector(".delete-button").focus();
  } else if (event.target.closest(".delete-confirm-button")) {
    saveNext(items.filter((entry) => entry.id !== item.id), "Note removed from the board.");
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
    const savedItems = readItems();
    if (!savedItems) {
      items = DEMO_ITEMS;
      writeItems(items);
    } else {
      const savedIds = new Set(savedItems.map((item) => item.id));
      const demoById = new Map(DEMO_ITEMS.map((item) => [item.id, item]));
      const newDemoItems = DEMO_ITEMS.filter((item) => !savedIds.has(item.id));
      let updatedSavedItems = false;
      const refreshedItems = savedItems.map((item) => {
        const demoItem = demoById.get(item.id);
        if (!demoItem || item.image === demoItem.image) return item;
        updatedSavedItems = true;
        return { ...item, image: demoItem.image };
      });
      items = [...refreshedItems, ...newDemoItems];
      if (newDemoItems.length || updatedSavedItems) {
        try {
          writeItems(items);
        } catch (error) {
          items = savedItems;
          showToast(error instanceof StorageError ? error.message : "New demo notes could not be added.");
        }
      }
    }
  } catch (error) {
    items = DEMO_ITEMS;
    showToast(error instanceof StorageError ? error.message : "Saved items could not be loaded.");
  }
  const savedTheme = readTheme();
  const preferredTheme = savedTheme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = preferredTheme;
  const themeButton = document.querySelector("#theme-toggle");
  themeButton.setAttribute("aria-label", `Switch to ${preferredTheme === "dark" ? "light" : "dark"} mode`);
  themeButton.querySelector(".theme-icon").textContent = preferredTheme === "dark" ? "☼" : "◐";
  document.querySelector('meta[name="theme-color"]').content = preferredTheme === "dark" ? "#111d2a" : "#dfe6ef";
  render();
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
grid.addEventListener("click", handleGridClick);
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
  if (event.key === "/" && !dialog.open && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    filters.search.focus();
  }
});

start();
