import type { FilmPart } from "@shared/film";
import { cn } from "cn";
import { RefreshCwIcon } from "lucide-react";
import { useRefreshFilmPart } from "./catalog.ts";

const PART_LABELS: Record<FilmPart, string> = {
  imdbRating: "IMDb rating",
  ageRating: "age rating",
  overview: "description",
  genres: "genres",
  cast: "cast",
  poster: "poster",
  trailer: "trailer",
  watchLinks: "watch links",
  runtime: "length",
  releaseDate: "release date",
};

/** Shown in place of a part that has no data. The button tries to load only that part. */
export const MissingPart = ({
  filmId,
  part,
  shortLabel,
  className,
}: {
  readonly filmId: number;
  readonly part: FilmPart;
  /** For narrow places. The default text names the part in full. */
  readonly shortLabel?: string;
  readonly className?: string;
}) => {
  const { refresh, isPending } = useRefreshFilmPart();
  const label = PART_LABELS[part];
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => refresh(filmId, part)}
      aria-label={`Try to load the ${label} again`}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2",
        className,
      )}
    >
      {shortLabel ?? `No ${label}`}
      <RefreshCwIcon
        aria-hidden
        className={cn("size-3.5", isPending && "animate-spin")}
      />
    </button>
  );
};
