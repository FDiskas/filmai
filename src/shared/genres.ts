/** TMDB movie genre ids and their English names. */
export const GENRES = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
] as const;

/** The 10 most popular genres that the scheduled import fills. */
export const IMPORTED_GENRE_IDS: readonly number[] = [
  28, 35, 18, 53, 12, 878, 27, 16, 14, 80,
];

/** Documentary and TV Movie films never enter the app. */
export const EXCLUDED_GENRE_IDS: readonly number[] = [99, 10770];

/** Shorter films are short films, which the catalog does not contain. */
export const MIN_FEATURE_RUNTIME_MINUTES = 60;

const genreNamesById = new Map<number, string>(
  GENRES.map(({ id, name }) => [id, name]),
);

export const getGenreName = (id: number): string =>
  genreNamesById.get(id) ?? "Other";
