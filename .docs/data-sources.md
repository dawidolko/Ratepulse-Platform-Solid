# Data sources

Checked on 2026-12-01. Check again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                                          | What it gives                                                 | Access         | Terms                                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| NBP Web API (api.nbp.pl)                        | Tables A (from 2002), B and C, and the gold price (from 2013) | Public, no key | Public information published by NBP                                                                  |
| Frankfurter (api.frankfurter.dev), ECB provider | ECB euro reference rates from 1999                            | Public, no key | Figures from a provider endpoint stay under that provider's terms, so the ECB is named as the source |

Frankfurter's FAQ, read on 2026-12-01: no quotas but rate limiting against abuse, free for commercial use, and no logging of personal data, IP addresses or request URLs (the public instance runs behind Cloudflare). The terms pages of NBP and the ECB were not re-read on that date.

## Rules

- A source that needs a key is called only by a job, never by the browser. Neither source needs one today.
- Each job sends a descriptive User-Agent, pauses between requests, honours `Retry-After` and asks only for dates it does not have yet. NBP allows windows of at most 93 days.
- A source that changes its shape makes its job fail, so nothing half-written is committed.
- Each screen shows the source and the fixing date.
