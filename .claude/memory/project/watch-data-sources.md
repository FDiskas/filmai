---
name: watch-data-sources
description: Why direct links and prices come from the Streaming Availability API, with Watchmode as the fallback
keywords: [streaming availability, movie of the night, watchmode, justwatch, tmdb, prices, deep links, lithuania, go3, telia play, apple tv, quota, cache, fallback]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- Main source: Streaming Availability API (Movie of the Night). Fallback: Watchmode, optional.
- A request happens only when a user opens a film or uses its refresh button. No job loads direct links. The user does not need current links for all films.
- Offers stay for 30 days, also when the answer has no offers.
- When the main source fails, the Watchmode result is temporary: after one day, the next open asks the main source again.
- TMDB stays the source for Go3 and Telia Play. No open API has direct links for them.

### Why
- Test with 20 random catalog films in LT: direct links for 16 of 17 Apple TV shop films, all with EUR prices, and for all 11 Netflix, Disney+, and HBO Max offers. Watchmode had 1 of 193 for the Apple TV shop.
- One request gives all countries. The free plan has 1,000 requests per month and allows commercial use and storage. The next plan costs $59.
- Rejected: the JustWatch partner API needs a contract. Its unofficial API and scrapers are not licensed.

### How to apply
- The API terms require the credit text with its link in `attribution.tsx`.
- All servers with the same key share the 1,000 requests. The quota starts again on the first day of the month.
- The API calls the Amazon shop and the Amazon subscription "Prime Video". `service-names.ts` splits them by offer type.
- Watchmode sends prices without a currency and lists no rent or buy offers in LT.

Related: [[service-search-links]], [[spec-conflict-decisions]], [[catalog-growth]]
