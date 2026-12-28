import { useLocation } from "wouter";
import { isFilmPath } from "@/lib/film-path";
import { FilmPageSkeleton } from "./film-page-skeleton.tsx";
import { FilmGridSkeleton } from "./page-states.tsx";

/** Shown inside the app shell while the data of a page loads. */
export const PageSkeleton = () => {
  const [location] = useLocation();
  return isFilmPath(location) ? <FilmPageSkeleton /> : <FilmGridSkeleton />;
};

/** Shown before the app shell exists, so it leaves the space of the header free. */
export const StartupSkeleton = () => (
  <div className="mx-auto w-full max-w-7xl px-4 pt-18 pb-4 sm:px-6">
    <PageSkeleton />
  </div>
);
