# Changelog

## 1.1.1 (2027-01-01)

- On phones the support and accessibility buttons stand in the right corner, where lines of text end, instead of on the left, where every line begins. They slide away while the page is scrolled down and come back on scrolling up, at the top, at the end and on keyboard focus. The notice about a new version and the last row of the footer leave that corner free, and the footer is shorter. On wider screens nothing changes.
- Support has two choices, GitHub Sponsors and Buy Coffee. The empty place kept for a Patronite link is gone, together with its texts.

## 1.1.0 (2026-12-30)

Controls that are easier to use, on the accessible components of Kobalte. The look, the colours and the content stay.

- Choosing a currency is a search: type a code, a name or a country ("eur", "zloty", "Norwegia"; accents and case do not matter), the best match comes first and Enter takes it. It works in the header, on the trip calculator, in the rate watch and on the history page, where picking a currency adds it at once.
- The rate board starts with twelve rows, the main currencies first, and opens to all of them with one button. Its columns sort by code, change and place in the range; on a phone the same orders are in a list. The order and the full board are kept in the address, and a watched currency that crossed its level is always shown.
- The movers and the slider with all currencies share one section with two tabs. The questions are an accordion; their answers are also in the page without JavaScript, and the browser's search opens the right one.
- Short explanations of the range, the mid rate, the spread and the troy ounce open beside the term.
- The currency page has a chart range of 30 days, 90 days or a year, and says "1 EUR = 4.4313 PLN" in one line.
- The trip calculator asks in the order of the trip, with the amount and the paying currency side by side; the period to compare with stands next to the result, which is no longer green (green means a rise).
- A calmer layout: no side stripes, no small labels above headings, steps, audience and next steps without boxes, no section fading in on scroll. "On this page" is kept only on the pages with many sections. The home page is about a third shorter.
- Phones: the summary, watch, gold and data status tables stack instead of scrolling sideways, targets are at least 44 px, and the chart buttons show only their icons.
- The zoom slider of the charts uses the colours of the theme, and the gold range shows two decimals like the price.

## 1.0.2 (2026-12-26)

New pictures for shared links.

- Shared links have a new picture: the page itself above a band with the logo, the name and the address.

## 1.0.1 (2026-12-25)

Small fixes.

- The update notice fits a phone: the words and the close button on one row, "Refresh" over the full width below, so nothing runs out of the box at 320 px.
- The support button hides while the accessibility panel is open, so the two no longer stand on each other.

## 1.0.0 (2026-12-07)

- Support Ratepulse with Buy Coffee as well as GitHub Sponsors: a support block in the footer with both, a heart "Support" menu in the header (heart only from 1000 to 1099 px, at the end of the menu drawer below that), Buy Coffee next to GitHub Sponsors on the support page and the home page, the shared floating support button, and both links in `FUNDING.yml`. The footer's third column is now "Project".
- Ratepulse can be installed as an app: a Polish and an English manifest (each page links its own language), a maskable icon, a service worker that keeps the start pages for offline use and serves the hashed build files from its cache (pages and data stay network-first, the NBP and ECB calls are never touched), a notice when a new version is ready and an "Install app" button in the footer that shows only when the browser offers installation.
- The header no longer wraps onto two lines: the navigation folds into the menu below 1000 px instead of 861 px (the Polish links did not fit from 861 to about 990 px), and below 390 px the brand shows only its mark (at 360 to 389 px the toolbar used to drop to a second line).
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
