# Ratepulse

> 💱 **Currencies and gold, with the story behind the numbers**

Ratepulse shows exchange rates and the price of gold the way people use them: is today a good day to buy euros, how far has the dollar moved this year, what does a week in Croatia cost in złoty now compared with last summer. Polish rates come from the National Bank of Poland, and reference rates for every other currency from the European Central Bank.

![Status](https://img.shields.io/badge/status-planning-orange) ![Version](https://img.shields.io/badge/version-0.1.0-blue) ![SolidJS](https://img.shields.io/badge/SolidJS-2f3b52) ![Apache ECharts](https://img.shields.io/badge/Apache_ECharts-2f3b52) ![License](https://img.shields.io/badge/License-MIT-green)

**Status:** planning. This release (v0.1.0) holds the plan, the structure and the data sources; the application is built in the next releases. Planned address: [ratepulse.dawidolko.pl](https://ratepulse.dawidolko.pl).

---

## 🎯 Planned Features

- **Today in context**: each rate with its position in the last 30, 90 and 365 days
- **History** back to the first published rate, with zoom and comparison of several currencies
- **Gold** in PLN and EUR per gram and per ounce
- **Trip calculator**: a budget in your currency, converted with today's rate and with last year's
- **Rate watch**: highlight a currency in the browser when it crosses a level you set

## 🌍 Poland First, Then Everywhere

Any base currency can be chosen. NBP covers the złoty in depth and the ECB reference rates cover more than thirty currencies, so the site works for users outside Poland as well.

## 📡 Data Sources

| Source                            | What it gives                                       | Access         | Terms                 |
| --------------------------------- | --------------------------------------------------- | -------------- | --------------------- |
| NBP API                           | PLN exchange rates (tables A, B, C) and gold prices | Public, no key | Public information    |
| Frankfurter (ECB reference rates) | Euro reference rates for about thirty currencies    | Public, no key | ECB data, attribution |

Data refresh: **daily, after each fixing**. Every screen names its source and the time of the last update. The terms of each source are checked again before launch.

## 🏗️ Architecture

A daily job extends the history in `data/`; today's rates are fetched in the browser directly, since both sources allow it. Everything else runs on the device.

## 🛠️ Technology Stack

| Area      | Choice                                    |
| --------- | ----------------------------------------- |
| Framework | SolidJS with Vite, TypeScript             |
| Charts    | Apache ECharts                            |
| Data jobs | Node 24 scripts, scheduled GitHub Actions |
| Hosting   | GitHub Pages                              |

## 🎨 Design

A trading terminal made friendly: a dark grid, a pulse line that beats with the latest change, green and red tickers and big, readable numbers.

## 📁 Project Structure

```
Ratepulse-Platform-Solid/
├── .docs/                 Architecture, data sources and roadmap notes
├── .github/FUNDING.yml    GitHub Sponsors button
├── data/                  Snapshots written by the fetch jobs (JSON), committed
├── docs/readme/           Banner and screenshots for this README
├── lang/                  pl.json and en.json, every visible string
├── public/                Static files served as they are
├── scripts/fetch/         One job per data source, run on a schedule
├── src/                   The application
├── .env.example           Names of the keys the jobs need (values never in git)
├── AGENTS.md              Rules for coding agents working in this repository
├── CHANGELOG.md
├── CNAME                  ratepulse.dawidolko.pl
└── LICENSE
```

## 🗺️ Roadmap

- [x] **v0.1.0**: plan, data sources, structure
- [ ] **v0.2.0**: data jobs and the first snapshots in `data/`
- [ ] **v0.3.0**: the main screens in Polish and English
- [ ] **v0.4.0**: accessibility pass, tests, SEO
- [ ] **v1.0.0**: public launch at [ratepulse.dawidolko.pl](https://ratepulse.dawidolko.pl)

## 🔗 Related Projects

- **[Citymatch](https://citymatch.dawidolko.pl)**: find the city that fits your life

## 💖 Support

Ratepulse will be free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). The data belongs to its sources and is used under their terms listed above.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
