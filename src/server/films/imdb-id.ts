const IMDB_ID = /^tt(\d+)$/;
const MIN_DIGITS = 7;

export const parseImdbId = (imdbId: string): number | null => {
  const digits = IMDB_ID.exec(imdbId)?.[1];
  return digits === undefined ? null : Number(digits);
};

export const formatImdbId = (imdbNumber: number): string =>
  `tt${String(imdbNumber).padStart(MIN_DIGITS, "0")}`;
