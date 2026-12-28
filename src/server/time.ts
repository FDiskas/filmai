export type Clock = () => number;

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const toIsoDate = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

/** The oldest release date that still belongs to the main catalog. */
export const getMainCatalogStartDate = (
  now: number,
  maxAgeYears: number,
): string => {
  const date = new Date(now);
  date.setUTCFullYear(date.getUTCFullYear() - maxAgeYears);
  return toIsoDate(date.getTime());
};
