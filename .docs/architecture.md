# Architecture

A static site: no server, no database, no accounts. A daily job extends the history in `data/`; the latest fixing is also fetched in the browser, since both sources allow it. Everything else runs on the device.

## Stack

- **Framework:** SolidJS with Vite, TypeScript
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

## Data flow

1. `update-data.yml` runs both jobs on working days. It commits only when rates changed (a new fetch time alone does not count) and then starts `deploy.yml`.
2. The browser loads the snapshot first, then asks NBP and Frankfurter for the latest fixing with a six second limit. A newer fixing is appended in memory.
3. Long histories always come from the snapshot, and their source line says so.

Rate watches and the theme choice are kept in `localStorage`.
