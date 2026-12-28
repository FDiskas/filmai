import type { ReactNode } from "react";

/**
 * The text stands below or beside the image and never on it, because the TMDB terms do not allow
 * changed images.
 */
export const FilmHero = ({
  backdropUrl,
  children,
}: {
  readonly backdropUrl: string | null;
  readonly children: ReactNode;
}) =>
  backdropUrl === null ? (
    <div>{children}</div>
  ) : (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center md:gap-8">
      <div className="-mx-4 sm:mx-0 md:order-last">
        <img
          src={backdropUrl}
          alt=""
          fetchPriority="high"
          className="aspect-video w-full bg-secondary object-contain sm:rounded-lg"
        />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
