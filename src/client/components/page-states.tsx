import { cn } from "cn";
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
  <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-12 text-center">
    <h2 className="text-xl font-semibold">{title}</h2>
    <div className="text-muted-foreground">{children}</div>
    {action}
  </div>
);

export const FILM_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-x-3 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-x-4";

export const FilmGridSkeleton = () => (
  <div
    className={`${FILM_GRID_CLASS} mx-auto w-full max-w-7xl p-4 sm:p-6`}
    role="status"
    aria-label="Loading films"
  >
    {Array.from({ length: SKELETON_COUNT }, (_, index) => (
      <Skeleton key={index} className="aspect-2/3 rounded-md" />
    ))}
  </div>
);

export const PageHeading = ({
  title,
  children,
  action,
}: {
  readonly title: string;
  readonly children?: ReactNode;
  /** A control for the whole page, beside the title. */
  readonly action?: ReactNode;
}) => (
  <header className="space-y-1">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h1 className="text-xl font-bold wrap-break-word sm:text-2xl">{title}</h1>
      {action}
    </div>
    {children && (
      <div className="max-w-prose text-sm text-muted-foreground">{children}</div>
    )}
  </header>
);

/** A titled block of a page with text or fields. */
export const Panel = ({
  title,
  children,
  className,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly className?: string;
}) => (
  <section className={cn("space-y-3 rounded-lg border bg-card p-4", className)}>
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
);
