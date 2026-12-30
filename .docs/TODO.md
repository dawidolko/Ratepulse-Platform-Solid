# Ratepulse: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-02)

Version 1.0.0-rc.1 adds the photo hero, home sections, section lists, pagination, chart controls, English URLs and a strict CSP. Version 0.9.0 was live at https://ratepulse.dawidolko.pl with HTTPS enforced. Both data sources are connected and keyless. `npm run check` passed locally, and the deploy and data workflows each had a green run.

## Rules

- Code, docs and commit messages in English, Conventional Commits, no `Co-Authored-By` or "generated with" trailers.
- One multi-line header comment at the top of each source file, no comments inside function bodies.
- Every visible string in `lang/pl.json` and `lang/en.json`, same keys.
- Only real data from the sources in [data sources](data-sources.md). Never commit or print a key.
- No new paid service, no account creation. Stage files by name, never force push, never skip a hook or weaken a test.
- One agent per repository at a time.

## References

- Structure, quality gates, deploy workflow, README shape: the public repository `dawidolko/ZbudujKompa`.
- Accessibility panel: `public/a11y/` (the same copy as in `dawidolko/CVForge-Platform`). Never claim it makes a site WCAG compliant.

## Tasks

### 1. Application

- [x] **Planned features** from the first plan: rates in context, history with zoom and comparison, gold, trip calculator, rate watch, any base currency.
- [x] **Data jobs** for NBP and the ECB, with a first snapshot.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build`, `verify` and `check` pass.
- [x] **Tests.** Unit tests, and Playwright tests of the main flows and both themes.
- [x] **Accessibility, automated and scripted.** axe on 19 pages in both themes and at 360 px; keyboard focus visible and not covered, and no sideways scroll at 320 px, on eight pages.
- [ ] **Accessibility, by a person.** A screen reader pass (VoiceOver or NVDA) and a 400% zoom walk-through; record the result on the accessibility page.
- [x] **SEO.** Meta tags, hreflang, sharing image, JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`; the SEO checker passed on five live pages.
- [x] **Performance.** Lighthouse on the live site, see the release notes. The ECharts chunk is about 550 kB (185 kB gzipped) and loads only where a chart is drawn.
- [x] **Design.** Light and dark reviewed on screenshots, desktop and phone.
- [x] **Controls (1.1.0).** Currency search, sortable board, tabs, accordion, explanations and the drawer on Kobalte 0.13.
- [ ] **Bundle size.** The controls of 1.1.0 added about 48 kB gzipped to the main script. Load each page in its own chunk so the home page does not carry the others.
- [ ] **Kobalte 2.** It needs Solid 2; move both together when the ESLint plugin and the Vite plugin support it.

### 3. Support

- [x] **GitHub Sponsors** link in the footer and on the Support page, PL and EN.
- [ ] **Patronite.** The owner gives the address; set `PATRONITE_URL` in `src/config.ts`, then add the `custom:` entry to `.github/FUNDING.yml`.

### 4. Publication

- [x] **Deploy workflow** behind the quality gates, and a scheduled data workflow.
- [x] **Go live.** Custom domain, HTTPS enforced, live pages checked in a headless browser.
- [x] **README** with banner and screenshots, `.docs/` and `CHANGELOG.md`.
- [x] **Release** v0.9.0.
- [ ] **First scheduled data run.** Only a manual run has been seen. After a working day, check that the cron run committed new rates and started a deploy.
- [ ] **Source terms.** Re-read the NBP and ECB terms and update [data sources](data-sources.md) before v1.0.0.
