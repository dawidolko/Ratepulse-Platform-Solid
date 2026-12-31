# Architecture

A static site: no server, no database, no accounts. A daily job extends the history in `data/`; the latest fixing is also fetched in the browser, since both sources allow it. Everything else runs on the device.

## Stack

- **Framework:** SolidJS with Vite, TypeScript
- **Controls:** `@kobalte/core` 0.13 (MIT), headless and accessible components for Solid 1. Version 2 of Kobalte needs Solid 2, so the 0.13 line stays until the app moves; the version is pinned
- **Charts:** Apache ECharts, in its own chunk, loaded where a chart is drawn
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages

## Parts

| Path                            | Role                                                                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes.ts`                 | The route table shared by the app and the prerender step. Polish at `/`, English under `/en/`, each with its own slugs.                                                                                               |
| `src/lib/`                      | Pure logic (statistics, cross rates, gold units, trip, watches, formatting) and data loading                                                                                                                          |
| `src/pages/`, `src/components/` | The screens. The site is a multi-page app: links are plain anchors.                                                                                                                                                   |
| `scripts/build/prerender.ts`    | One HTML file per page and language with title, description, canonical, hreflang, Open Graph, JSON-LD and a `noscript` fallback with real rates; also `404.html`, `sitemap.xml`, `robots.txt` and the copy of `data/` |
| `src/config.ts`                 | Site constants, including `PATRONITE_URL` (the link is hidden while it is empty)                                                                                                                                      |

## Controls

Every popup, tab, toggle and disclosure with its own keyboard behaviour is a Kobalte component dressed by `src/styles/app.css`. Kobalte positions popups with style attributes, which the policy allows (`style-src-attr`); no script or stylesheet comes from another origin.

| Component                           | Kobalte part      | Used for                                                                                                                                         |
| ----------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/ui/Picker.tsx`      | Popover, Combobox | Every currency and destination choice. The ranking is ours (`src/lib/search.ts`): exact code, start of code, start of name, later word, country. |
| `src/components/ui/SelectField.tsx` | Select            | Short lists: rows per page, the order of the board on a phone                                                                                    |
| `src/components/ui/HelpTip.tsx`     | Popover           | Explanations of a term, texts in `help.*`                                                                                                        |
| `src/components/ui/Questions.tsx`   | Accordion         | Questions. Closed answers stay in the page as `hidden="until-found"`; the prerendered `noscript` fallback holds them too                         |
| `src/components/Segmented.tsx`      | SegmentedControl  | Time ranges, units, modes                                                                                                                        |
| `src/components/Layout.tsx`         | Dialog            | The drawer menu below 1000 px                                                                                                                    |
| `src/components/Landing.tsx`        | Tabs              | Movers and all currencies                                                                                                                        |

The board keeps its state in the address: `sort=code|change|position-asc|desc` and `board=all` (`src/lib/board-view.ts`, `src/lib/address.ts`). Without them it shows the main currencies first, twelve rows, plus any watched currency that crossed its level.

## Data flow

1. `update-data.yml` runs both jobs on working days. It commits only when rates changed (a new fetch time alone does not count) and then starts `deploy.yml`.
2. The browser loads the snapshot first, then asks NBP and Frankfurter for the latest fixing with a six second limit. A newer fixing is appended in memory.
3. Long histories always come from the snapshot, and their source line says so.

Rate watches and the theme choice are kept in `localStorage`.

## Installable app

- **Manifests:** `public/manifest.webmanifest` (Polish, `start_url` `/`) and `public/manifest-en.webmanifest` (English, `start_url` `/en/`) share `id` and `scope` `/`, the dark board colour `#0d1719` and the 192, 512 and maskable 512 icons. `index.html` links the Polish one; the prerender step swaps in the English one on every `/en/` page, so each page links the manifest of its own language.
- **Service worker:** `public/sw.js`, hand-written. Pages and the JSON snapshot in `/data/` are network-first, so a visit always gets the latest deploy and snapshot, and the cached copy is used only offline. Only the content-hashed files in `/assets/` (`name-<hash>.js`, `.css`, `.woff2`) are cache-first. Requests to other origins, including the live NBP and Frankfurter calls, are never touched. The start pages `/` and `/en/`, `pwa.js` and the support button are cached at install. `.tools/scripts/stamp-sw.mjs` runs at the end of `npm run build`: it stamps the commit SHA into the cache name (`ratepulse-<sha>`), and the new worker deletes older caches when it activates. It also strips the header comments of `sw.js` and `pwa.js` from `dist/`.
- **Helper:** `public/pwa.js` registers the worker, shows an update notice when a new deploy is waiting (the page reloads once the reader accepts), and sets `<html data-pwa>` to `prompt` or `ios` when the app can be installed. Only then does CSS show the footer's install button.
- **CSP:** `worker-src 'self'` and `manifest-src 'self'` in the meta policy of `index.html`.

## Support placements

GitHub Sponsors and Buy Coffee (`SPONSORS_URL`, `BUYCOFFEE_URL` in `src/config.ts`) appear in four places, all from `src/components/Support.tsx` except the last two:

- the header pill "Wesprzyj" / "Support" with a small panel (hover, focus or click; Escape and an outside click close it). From 1000 to 1099 px it shows only the heart. Below 1000 px the navigation folds into the drawer, which ends with the same two options;
- the footer support block, with `data-support` on both links;
- the support page and the home page's support card;
- the shared floating button, `public/support/`, a byte-identical copy of the master in the profile repository (ignored by Prettier and ESLint). It sits above the accessibility button in the bottom-left corner, so up to 1360 px the footer keeps 9rem of room below its last row;
- `public/float-tuck.js`, one file without dependencies, the same in the sibling apps. Below 640 px it puts both buttons in the bottom-right corner, moves them under the edge while the page is scrolled down and brings them back on scrolling up, at the top, at the end of the page and on keyboard focus. The update notice and the last row of the footer leave that corner free.
