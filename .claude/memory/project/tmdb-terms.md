---
name: tmdb-terms
description: TMDB terms that shaped the recommendations, the image proxy, and the search filter
keywords: [tmdb, embeddings, machine learning, recommendations, images, proxy, cache, brand, search]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- No embeddings or other models on film data. Recommendations compare genres, lead actors, and decades with fixed weights.
- TMDB images load through `/images` on our server, never directly from `image.tmdb.org`.
- TMDB images stay whole and without overlays or opacity.
- The internal names `Filmai` (Evolu database) and `filmai-recovery` (recovery files) stay, although the app has an English name.

### Why
- The TMDB terms forbid use "in connection with, including for training" ML or AI, so a local model is not allowed either.
- The TMDB image server sends a cache time of 369 days. The terms allow 6 months.
- The terms allow a cache, but they forbid "derivatives of TMDB Content". They do not say if a CSS overlay is a derivative, so the app avoids overlays.
- A new Evolu database name hides the existing data of all users.

### How to apply
- A hero shows the whole backdrop, and its text stands below or beside the image (`film-hero.tsx`). Do not copy the text-on-image look of Netflix.
- TMDB search also matches translated titles ("Kopa" finds Dune) and split words ("d'une" for "dune"). Filter its results only when the query is the whole title of a result.
- Watchmode gives prices without a currency. In LT it lists no rent or buy offers, so prices there are not available.

Related: [[spec-conflict-decisions]]
