import {
  EXCLUDED_GENRE_IDS,
  MIN_FEATURE_RUNTIME_MINUTES,
} from "@shared/genres.ts";
import type { FilmDetails } from "./film-record.ts";

/** A film with an unknown runtime is only incomplete, so it counts as a feature film. */
export const isFeatureFilm = ({
  genreIds,
  runtimeMinutes,
}: Pick<FilmDetails, "genreIds" | "runtimeMinutes">): boolean =>
  !genreIds.some((id) => EXCLUDED_GENRE_IDS.includes(id)) &&
  (runtimeMinutes === null || runtimeMinutes >= MIN_FEATURE_RUNTIME_MINUTES);
