<p align="center">
  <a href="https://ratepulse.dawidolko.pl/en/"><img src="docs/readme/banner.webp" alt="Ratepulse: currencies and gold, with the story behind the numbers" width="100%"></a>
</p>

# Ratepulse

> **Currencies and gold, with the story behind the numbers**

**Ratepulse** shows exchange rates and the price of gold the way people use them: is today a good day to buy euros, how far has the dollar moved this year, what does your holiday budget buy now compared with last summer. Złoty rates come from the National Bank of Poland (NBP), and rates for other base currencies from the euro reference rates of the European Central Bank (ECB). It is published in Polish and English, fully static, with no accounts, no ads and no tracking.

**Live:** [ratepulse.dawidolko.pl](https://ratepulse.dawidolko.pl) (Polish) · [ratepulse.dawidolko.pl/en/](https://ratepulse.dawidolko.pl/en/) (English)

[![Deploy](https://github.com/dawidolko/Ratepulse-Platform-Solid/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Ratepulse-Platform-Solid/actions/workflows/deploy.yml)
[![Update data](https://github.com/dawidolko/Ratepulse-Platform-Solid/actions/workflows/update-data.yml/badge.svg)](https://github.com/dawidolko/Ratepulse-Platform-Solid/actions/workflows/update-data.yml)
![SolidJS](https://img.shields.io/badge/SolidJS-1.9-2c4f7c?logo=solid&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Apache ECharts](https://img.shields.io/badge/Apache%20ECharts-6-aa344d?logo=apacheecharts&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **Today in context**: every rate with its change since the last fixing and its place in the range of the last 30, 90 or 365 days
- **Any base currency**: the złoty on NBP table A, other bases as cross rates from the ECB euro rates; NBP table B adds weekly rates of other currencies
- **A page per currency**: history, ranges, and for table C currencies the NBP buy and sell rates with the spread
- **History** from 2002 (NBP) and 1999 (ECB): up to four currencies, as a rate or as a change in percent, kept in the address so a chart can be shared
- **Gold** in PLN and EUR per gram and per troy ounce, since 2013
- **Trip calculator**: a budget or a price abroad at today's rate and at the rate of a month, half a year, a year or two years ago
- **Find it fast**: every currency choice is a search by code, name or country, without accents, and the rate board sorts by code, change or place in the range
- **Rate watch**: levels you set are highlighted when a rate crosses them; they stay in your browser
- **Data you can check**: every screen names its source and fixing date and says whether it was confirmed with the source during your visit

## Screenshots

| Today, dark                                                                 | Today, light                                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ![Exchange rates today in the dark theme](docs/screenshots/today-dark.webp) | ![Exchange rates today in the light theme](docs/screenshots/today-light.webp) |

| History                                                                                 | One currency                                                                                  |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| ![Rate history of three currencies over five years](docs/screenshots/history-dark.webp) | ![The euro page with ranges and NBP buy and sell rates](docs/screenshots/currency-light.webp) |

| Gold                                                                       | Trip calculator                                                                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ![Gold price per gram and per troy ounce](docs/screenshots/gold-dark.webp) | ![Trip calculator comparing today with a year ago](docs/screenshots/trip-light.webp) |

| Rate watch                                      | About the data                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| ![Rate watch](docs/screenshots/watch-dark.webp) | ![About the data with the section list](docs/screenshots/data-light.webp) |

<p align="center">
  <img src="docs/screenshots/mobile-dark.webp" alt="Exchange rates on a phone, dark theme, in Polish" width="260">
  <img src="docs/screenshots/mobile-light.webp" alt="Trip calculator on a phone, light theme, in Polish" width="260">
</p>

## Design

A trading terminal made friendly: a faint grid like oscilloscope glass in the dark theme and chart paper in the light one, a hero over a photo of a Warsaw exchange office board with live tiles and sparklines, and big numbers set in [Recursive](https://www.recursive.design/), self-hosted. Rises and falls always carry an arrow and a sign as well as a colour. Pages with many sections have an "On this page" list that follows the reader; all share paginated tables whose page is kept in the address, visible zoom, reset and fullscreen buttons on every chart, and a next-steps strip. Motion is short and uses only transform and opacity; it is off with reduced motion.

Photos are public domain or CC0 and are credited in `public/credits.json` and on the data page. URLs are English in both languages (`/history/`, `/en/history/`); the old Polish paths (`/historia/`, `/waluta/eur/` and so on) redirect through generated static pages.

## Technology Stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Framework | SolidJS with Vite, TypeScript                                  |
| Controls  | [Kobalte](https://kobalte.dev/) (MIT), unstyled and accessible |
| Charts    | Apache ECharts, loaded only where a chart is drawn             |
| Pages     | A prerender script writes one HTML file per page and language  |
| Data jobs | Node 24 scripts, run by scheduled GitHub Actions               |
| Quality   | ESLint, Prettier, Vitest, Playwright, axe                      |
| Hosting   | GitHub Pages                                                   |

## Getting Started

You need Node.js 24 or newer. No API key is required.

```bash
git clone https://github.com/dawidolko/Ratepulse-Platform-Solid.git
cd Ratepulse-Platform-Solid
npm ci
npm run dev
```

| Command                | What it does                                                |
| ---------------------- | ----------------------------------------------------------- |
| `npm run build`        | Builds the app and prerenders every page into `dist/`       |
| `npm run serve`        | Serves `dist/` on port 4173                                 |
| `npm run fetch`        | Refreshes the snapshots in `data/` from NBP and Frankfurter |
| `npm run verify`       | Secret scan, typecheck, lint, format check and build        |
| `npm run check`        | `verify` plus the unit and browser tests                    |
| `npm run screenshots`  | Retakes the screenshots from a running `npm run serve`      |
| `npm run brand:assets` | Redraws the icons and the README banner                     |

The browser tests need Chromium once: `npx playwright install chromium`.

## Data Sources

| Source                                                | What it gives                         | Access         |
| ----------------------------------------------------- | ------------------------------------- | -------------- |
| [NBP Web API](https://api.nbp.pl/)                    | Tables A, B and C, and the gold price | Public, no key |
| [Frankfurter](https://frankfurter.dev/), ECB provider | ECB euro reference rates              | Public, no key |

A job runs on working days after the ECB fixing and commits the new snapshot to `data/`, which starts a deploy. Each visit also asks both sources for the latest fixing directly; if that fails, the page shows the snapshot and says so. See [.docs/data-sources.md](.docs/data-sources.md) for terms and limits.

The rates are reference rates for information. A bank or an exchange office applies its own rates, and nothing here is financial advice.

## Accessibility

The target is WCAG 2.2 level AA in both themes: landmarks, one `h1` per page, a skip link, visible focus, full keyboard use, a data table for every chart, reflow down to 320 px and reduced motion. An accessibility panel on every page adds text size, contrast, font and motion preferences. The panel does not by itself make a site compliant, and automated tests find only part of the problems. No screen reader pass has been done yet. The [accessibility statement](https://ratepulse.dawidolko.pl/en/accessibility/) lists the known limits.

## Testing

| Suite                        | What it covers                                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tests/unit/`                | Rate statistics, conversions, currency search, board order, routes, language files and the job parsers                                                       |
| `tests/theme.spec.mjs`       | System preference, the toggle, and the choice across pages and languages                                                                                     |
| `tests/interaction.spec.mjs` | The board with sorting, the currency search by keyboard, tabs, questions, explanations, history controls, trip calculator, rate watch, phone menu and reflow |
| `tests/layout.spec.mjs`      | No overflow at six widths in both themes, the drawer menu, section list, pagination in the address, old-path redirects and a crawl with hreflang pairs       |
| `tests/a11y.spec.mjs`        | axe (WCAG A and AA) on 19 pages in both themes, three pages at 360 px, and every kind of popup while it is open                                              |

The browser suites block the live API calls, so they run on the committed snapshot. The deploy workflow runs all of them before publishing.

## Project Structure

```
Ratepulse-Platform-Solid/
├── .docs/                 Architecture, data sources, roadmap and the work list
├── .github/               Deploy and data workflows, the Sponsors button
├── .tools/scripts/        Secret scan, static server, screenshots, brand assets
├── data/                  Snapshots written by the fetch jobs, committed
├── docs/                  README banner and screenshots
├── lang/                  pl.json and en.json, every visible string
├── public/                Icons, manifests, service worker, llms.txt, the accessibility panel, support button and float-tuck.js
├── scripts/build/         Prerender, sitemap and robots.txt
├── scripts/fetch/         One job per data source
├── src/                   The application
└── tests/                 Unit and browser tests
```

## Deployment

A push to `main` runs [deploy.yml](.github/workflows/deploy.yml): secret scan, typecheck, lint, format check, unit tests, build and browser tests, then GitHub Pages with the domain `ratepulse.dawidolko.pl`.

## Related Projects

- **[ZbudujKompa](https://github.com/dawidolko/ZbudujKompa)**: build your PC without guessing

## Support

Ratepulse is free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko) (monthly or one-time) or [Buy Coffee](https://buycoffee.to/dawidolko) (one-time, BLIK or card). Both links are in the footer, in the header's Support menu and on the support page.

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). The data belongs to its publishers and is used under their terms. Recursive is under the SIL Open Font License ([OFL.txt](src/fonts/OFL.txt)).

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
