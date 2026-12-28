import type { Film } from "@shared/film";

export const createFilm = (overrides: Partial<Film> = {}): Film => ({
  id: 1,
  imdbId: "tt0000001",
  title: "Test film",
  section: "main",
  overview: "A film.",
  releaseDate: "2020-05-01",
  runtimeMinutes: 100,
  imdbRating: 7.5,
  imdbVotes: 10_000,
  ageRating: "PG-13",
  genreIds: [18],
  cast: [{ id: 5, name: "Ada Actor", character: null, profilePath: null }],
  posterUrl: "https://image.tmdb.org/t/p/w500/poster.jpg",
  backdropUrl: null,
  trailerYoutubeId: "abc",
  popularity: 10,
  watchLinks: [
    {
      serviceId: "netflix",
      serviceName: "Netflix",
      type: "subscription",
      url: "https://www.netflix.com/title/1",
      source: "watchmode",
      logoUrl: null,
      price: null,
    },
  ],
  isAvailabilityKnown: true,
  ...overrides,
});
