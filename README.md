# Backtrack — Smart Lost & Found

Backtrack is a static, privacy-conscious campus lost-property board. Reports and resized photos stay in the browser's local storage; a small deterministic matcher suggests likely lost/found pairs without a backend or AI service.

## Screenshots

_Screenshot placeholder — add a screenshot of the board and report dialog here._

## Features

- Report lost or found items with a title, category, description, date, location, optional contact, and optional photo.
- Resize uploaded photos to a maximum 480 px on the longest side and JPEG quality 0.7 before saving.
- Search across title, description, location, and category; filter by type, category, and status; sort newest first.
- Expand possible matches to compare confidence, evidence, photo thumbnails, and shared contact details.
- Mark reports recovered or remove them with an in-card two-step confirmation.
- Start with a small demo board, including a strong Apple earbuds/AirPods match.
- Open item details by selecting a card, its photo, or its title; card action buttons remain independent.
- Start in dark mode, with an optional light theme. Theme preference and board posts persist locally.
- Semantic controls, visible keyboard focus, reduced-motion support, dialog validation, and responsive layouts.

## Run locally

The app uses ES modules, which browsers may block when `index.html` is opened directly as a `file://` URL. In VS Code, the simplest option is to install/use the Live Server extension, right-click `index.html`, then choose **Open with Live Server**.

Alternatively, if Python is installed, run this from the project folder:

```sh
cd "C:\Users\Sham B\Downloads\Assignment"
py -m http.server 8000
```

Then visit `http://localhost:8000`. If the `py` launcher is not available, use `python -m http.server 8000` instead. No app build, backend, or API key is required.

To publish on GitHub Pages, serve the repository root as static files.

Run the matching unit tests with Node.js:

```sh
node --test tests/matcher.test.js
```

## Project structure

```text
index.html                  Semantic page, report dialog, metadata and app shell
css/styles.css              Design tokens, responsive layout, light/dark themes
js/app.js                   Rendering, form, filters, storage coordination and events
js/matcher.js               Pure normalization, scoring and match suggestion functions
js/storage.js               Guarded localStorage helpers
images/                     One distinct local JPG photo for every demo card
tests/matcher.test.js       Node unit tests for matching behavior
robots.txt                  Crawler directives
sitemap.xml                 Static site map
.github/workflows/deploy.yml  GitHub Pages deployment workflow
```

The demo board includes illustrated notes for earbuds, a scarf, a bottle, shoes, a watch, a camera, sunglasses, bags, and headphones. Each of the 12 demo cards has its own local JPG from `images/`, downloaded from [Unsplash](https://unsplash.com/license). Existing saved boards get only missing demo records, and demo photos are refreshed without changing post status; existing user posts are kept.

## How the matching works

`js/matcher.js` normalizes report text by lowercasing, removing punctuation, filtering common words such as “lost”, “found”, “near”, “the”, and “my”, and applying a small plural stemmer. It maps terms to concept sets rather than requiring exact spelling. For example, “earbuds” and “AirPods” both map to `earbud`, while “AirPods” also maps to `apple`; “backpack” maps to `bag`. Independent dictionaries handle colour aliases and familiar campus locations.

The base score is a weighted sum:

| Signal | Weight |
| --- | ---: |
| Item concepts (`0.6 × overlap coefficient + 0.4 × Jaccard`) | 50% |
| Same category | 15% |
| Same normalized colour | 15% |
| Same normalized location group | 10% |
| Date proximity | 10% |

Unknown colour or location is neutral (0.5). Dates are directional: a find before the loss scores zero for the date component; a find on the loss date scores 1, linearly decaying to 0 over 30 days. A category mismatch multiplies the weighted result by 0.65. No shared item concept means no match; otherwise the displayed score is capped at 99. Only scores of 40 or more are suggested. Recovered reports are excluded.

**Example:** For “Lost black Apple earbuds” and “Found black AirPods near the cafeteria”, the shared concept set includes `earbud` and `apple`. With the same Electronics category, black colour, cafeteria/canteen location group, and dates one day apart, the signals are near their maximum. Their weighted score is over 99 before the display cap, so the pair appears as a **99%** match with item, colour, location, and date reasons.

The matcher is intentionally explainable and pure: its functions have no DOM or storage dependency, making the rules easy to test and change.

## Design decisions

- The noticeboard is composed of luggage-tag cards, with amber for lost items and teal for found items.
- Cool blue-grey backgrounds and deep navy text create a calm, readable contrast; CSS variables keep the two colour schemes coherent.
- Bricolage Grotesque gives headings a warm editorial character, balanced by Figtree for readable interface text.
- Native `<dialog>` provides a keyboard-friendly modal, and validation is presented inline instead of in browser alert dialogs.
- All user-entered content is inserted as text or escaped before entering generated HTML. Contact links are restricted to `mailto:` or sanitized `tel:` targets.
- The app does not upload data. This keeps the demo simple and private, but each browser/device has its own separate board.

## Limitations

- localStorage is per-browser and has limited capacity; large images are resized and quota failures are reported without discarding the current in-memory board.
- A report has no identity verification, moderation, or cross-device synchronization.
- Matching is rule-based and depends on a deliberately small synonym dictionary. It does not understand arbitrary context or image contents.
- User-provided contact details are visible to anyone using that browser profile; avoid posting sensitive information.

## Future improvements

- Add carefully bounded fuzzy matching for misspellings and richer stemming.
- Explore opt-in image similarity, with explicit privacy and consent controls.
- Add a secure backend for moderated, cross-device posts and controlled contact exchange.
- Add editing, expiry/archival policies, and pagination as the board grows.

## Deploy to GitHub Pages

The included GitHub Actions workflow publishes the repository root to GitHub Pages when changes are pushed to `main` (and supports manual runs). In GitHub, enable **Settings → Pages → Build and deployment → GitHub Actions**. Before a public launch, replace the example canonical, Open Graph, and sitemap URLs in `index.html` and `sitemap.xml` with the deployed site URL.
