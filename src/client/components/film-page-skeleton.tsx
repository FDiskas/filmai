import { Skeleton } from "./ui/skeleton.tsx";

const MARK_COUNT = 4;

/** Has the shape of the film page, so the content does not jump when it arrives. */
export const FilmPageSkeleton = () => (
  <div role="status" aria-label="Loading the film" className="space-y-6">
    <div className="-mt-4 grid gap-4 sm:mt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center md:gap-8">
      <Skeleton className="-mx-4 aspect-video rounded-none sm:mx-0 sm:rounded-lg md:order-last" />
      <div className="space-y-4">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-5 w-full max-w-xs" />
        <Skeleton className="h-12 w-full sm:w-48" />
        <div className="grid max-w-md grid-cols-4 gap-2">
          {Array.from({ length: MARK_COUNT }, (_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      </div>
    </div>
    <Skeleton className="h-28 w-full max-w-prose" />
  </div>
);
