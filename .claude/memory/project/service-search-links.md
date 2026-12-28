---
name: service-search-links
description: Which streaming services have a search page with the title in the address, and which do not
keywords: [watch links, search, go3, netflix, telia play, prime video, apple tv, disney, hbo max, cloudflare, tmdb]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- An offer without a direct link opens the search page of its service. If there is none, it opens TMDB with the label "Details on TMDB".
- Netflix and Go3 always get a search row when the film is not listed there. Go3 only in LT, LV, and EE.
- The addresses are in `src/client/films/service-search.ts`.

### Why
- TMDB gives one link per film, to its own page, and never a link to the service.
- Go3: `go3.<country>/search?query=`. TV3, the owner of Go3, uses this form in its articles, and the Web Archive has working copies.
- Telia Play: `/search?q=` redirects to `/paieska?q=`.
- Rejected: Disney+ and HBO Max search addresses return 404. The Apple TV web search does not find store films ("Forrest Gump is not available").

### How to apply
- Status 200 proves nothing, because these sites are single-page apps. Look at the results in a browser before you add a service.
- Go3 and Crunchyroll block automated browsers (Cloudflare), so check them by hand.

Related: [[tmdb-terms]], [[spec-conflict-decisions]]
