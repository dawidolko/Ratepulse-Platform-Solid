# scripts/fetch

One job per data source: `nbp.ts` and `ecb.ts`, with shared code in `lib/`. Each job writes only into `data/` and stays inside the source's limits. Run both with `npm run fetch`.
