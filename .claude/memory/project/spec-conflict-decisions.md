---
name: spec-conflict-decisions
description: How conflicts between decisions in filmu-rekomendacijos.md were settled
keywords: [comments, watchmode, tmdb, region, WATCH_REGION, adr, spec]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- No comments feature: decision 4 wins over the comment parts of decisions 2 and 11.
- Watch links: free Watchmode plan plus TMDB watch providers for all other regions. This extends ADR 1.
- No `WATCH_REGION` ENV: decision 8 wins over decision 1 and ADR 1. The region lives in the personal profile.

### Why
- The free Watchmode plan gives 2,500 credits per month and at most 3 countries. All 54 countries cost $349 per month (Startup plan).
- The free plan and the IMDb datasets allow only non-commercial use.

### How to apply
- The spec text still contains the old statements. Do not implement comments or `WATCH_REGION` from it.
- Trailers come only from KinoCheck (ADR 1). It often has none; do not add TMDB videos without a new decision.

Related: [[evolu-pitfalls]]
