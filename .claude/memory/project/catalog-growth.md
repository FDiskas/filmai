---
name: catalog-growth
description: Why search and a backfill job add films to the catalog
keywords: [catalog, import, backfill, search, admission, credits, enrichment]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- `backfill-import` adds the 5 most popular films for each genre and release year of the main catalog.
- Search adds a found film to the shared catalog only when it meets the import limits (`getQualityLimits`). Other results stay `cached`.

### Why
- `main-import` counts films that are already in the catalog and starts at the newest. Alone it never reaches older years: nothing from 2007 to August 2021 was in the catalog.
- Adding every search result was rejected. One search also returns unrelated films with very low ratings.

### How to apply
- Change limits only in `selection-rules.ts`. The imports and the search share them.
- A new database loads the direct links of the whole catalog again, which can use most of the monthly requests.
- `bun dev` reloads the server on each save and runs due jobs on `./data`. A new job starts at once and uses real API quota.

Related: [[watch-data-sources]], [[spec-conflict-decisions]], [[tmdb-terms]]
