# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                            | What it gives                                       | Access         | Terms                 |
| --------------------------------- | --------------------------------------------------- | -------------- | --------------------- |
| NBP API                           | PLN exchange rates (tables A, B, C) and gold prices | Public, no key | Public information    |
| Frankfurter (ECB reference rates) | Euro reference rates for about thirty currencies    | Public, no key | ECB data, attribution |

Refresh: daily, after each fixing.

## Rules

- A source that needs a key is called only by a job, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.
