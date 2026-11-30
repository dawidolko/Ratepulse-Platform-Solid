# Architecture

A daily job extends the history in `data/`; today's rates are fetched in the browser directly, since both sources allow it. Everything else runs on the device.

## Stack

- **Framework:** SolidJS with Vite, TypeScript
- **Charts:** Apache ECharts
- **Data jobs:** Node 24 scripts, scheduled GitHub Actions
- **Hosting:** GitHub Pages
