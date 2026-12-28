---
name: catalog-growth
description: Why search and a backfill job add films to the catalog, and why Watchmode links are not refreshed by schedule
keywords: [catalog, import, backfill, search, admission, watchmode, credits, enrichment]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- `backfill-import` adds the 5 most popular films for each genre and release year of the main catalog.
- Search adds a found film to the shared catalog only when it meets the import limits (`getQualityLimits`). Other results stay `cached`.
- Watchmode offers load once by schedule. Later they load when a user opens the film.
- The schedule refreshes only films that a region would lose without their Watchmode offers.

### Why
- `main-import` counts films that are already in the catalog and starts at the newest. Alone it never reaches older years: nothing from 2007 to August 2021 was in the catalog.
- Adding every search result was rejected. One search also returns unrelated films with very low ratings.
- The Watchmode free plan forbids to keep data for more than 30 days, so stored offers cannot simply stay. A monthly refresh of all films costs 2 credits per film, and the plan has 2,500 per month.

### How to apply
- Change limits only in `selection-rules.ts`. The imports and the search share them.
- All servers with the same `WATCHMODE_API_KEY` share the credits. A new database loads the links of the whole catalog again.
- `bun dev` reloads the server on each save and runs due jobs on `./data`. A new job starts at once and uses real API quota.

Related: [[spec-conflict-decisions]], [[tmdb-terms]]
