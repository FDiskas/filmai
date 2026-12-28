import type { ReactNode } from "react";
import { Skeleton } from "./ui/skeleton.tsx";

const SKELETON_COUNT = 12;

export const EmptyState = ({
  title,
  children,
  action,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}) => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
    <h2 className="text-2xl font-semibold">{title}</h2>
    <div className="text-muted-foreground">{children}</div>
    {action}
  </div>
);

export const FILM_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]";

export const FilmGridSkeleton = () => (
  <div
    className={`${FILM_GRID_CLASS} mx-auto w-full max-w-7xl p-4 sm:p-6`}
    role="status"
    aria-label="Loading films"
  >
    {Array.from({ length: SKELETON_COUNT }, (_, index) => (
      <Skeleton key={index} className="aspect-2/3 rounded-lg" />
    ))}
  </div>
);

export const PageHeading = ({
  title,
  children,
}: {
  readonly title: string;
  readonly children?: ReactNode;
}) => (
  <header className="space-y-1">
    <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
    {children && (
      <div className="max-w-prose text-muted-foreground">{children}</div>
    )}
  </header>
);
