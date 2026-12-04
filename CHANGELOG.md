# Changelog

## Unreleased

- Your currency now lives in the header, next to the language and theme switches, as one even toolbar of 44 px cells; every page that prices against it follows the choice. The trip calculator's field is now "You pay in".
- A rate ticker under the header on every page: the main currencies against the złoty from the latest NBP table A, each with its change, linking to the currency page.
- A terminal look: Recursive in its linear sans for words and linear mono for every figure, amber as the one accent for controls and focus (green and coral only mean up and down), machined 3 px corners instead of pills.
- Selects draw their own chevron with room around it; segmented choices are separate keys that wrap cleanly; the sources table stacks on phones; empty states are dashed slots.
- Every disclosure (questions, the weekly table, "On this page", all currencies) shows a chevron that turns when it opens. The language and theme cells are square, the same size as the menu button.
- The trip calculator and rate watch panels share one height, and an empty watch list fills its card. On narrow forms segmented keys fill their row, and the add-currency button stays next to its select.
- On phones the rate board stacks into one row per currency: code and name, rate and change, then the range bar.
- The movers band says so when no currency rose or fell; step one of "How it works" has a swap icon and the step labels are in sentence case.
- One spacing scale and a six-step type scale as tokens; a metric-matched Arial fallback for Recursive so the font swap moves no line.

## 1.0.0-rc.1 (2026-12-02)

- A hero over a photo of a Warsaw exchange office board with live EUR, USD, CHF and gold tiles (rate, change, 30-day sparkline, fixing date).
- New home sections: biggest movers, gold band, how it works, data source status with a stale label, who it is for, questions, support card and a closing call to action.
- Every inner page has an "On this page" list that follows the reader, a next-steps strip, and a drawer menu with focus trap on phones. The footer has a back-to-top button and the language switch.
- Long tables are paginated (10, 25 or 50 rows) with the page kept in the address. Charts have visible zoom in, zoom out, reset and fullscreen buttons.
- Short fade and slide animations, count-up on the hero figures and page transitions, all off with reduced motion.
- English URLs in both languages (`/history/`, `/gold/`, `/trip/`, `/watch/`, `/data/`, `/support/`, `/accessibility/`, `/currency/eur/`); the old Polish paths redirect.
- A strict Content-Security-Policy and referrer policy; photos credited on the data page and in `public/credits.json`.
- Tests: layout suite (no overflow at six widths, drawer, pagination, redirects, crawl, hreflang) next to the unit, theme, interaction and axe suites.

## 0.9.0 (2026-12-01)

First public version, at ratepulse.dawidolko.pl, in Polish and English.

- Today's rates with the change since the last fixing and the range of the last 30, 90 or 365 days, in any base currency.
- A page for each NBP table A currency, with buy and sell rates where table C has them.
- History charts since 2002 (NBP) and 1999 (ECB) with up to four currencies, each also as a table.
- The gold price in PLN and EUR per gram and per troy ounce since 2013.
- A trip calculator and a rate watch kept in the browser.
- Light and dark themes, layouts down to 320 px and an accessibility panel.
- Rates refreshed on working days from NBP and the ECB, and checked with the source on each visit.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (ratepulse.dawidolko.pl) and the GitHub Sponsors button.
