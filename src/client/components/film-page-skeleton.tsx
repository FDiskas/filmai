import { Skeleton } from "./ui/skeleton.tsx";

const GENRE_COUNT = 3;
const MARK_COUNT = 4;
const SERVICE_COUNT = 3;

const Repeated = ({ count, className }: { readonly count: number; readonly className: string }) =>
  Array.from({ length: count }, (_, index) => <Skeleton key={index} className={className} />);

/** Has the shape of the film page, so the content does not jump when it arrives. */
export const FilmPageSkeleton = () => (
  <div role="status" aria-label="Loading the film" className="space-y-6">
    <div className="-mt-4 grid gap-4 sm:mt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center md:gap-8">
      <Skeleton className="-mx-4 aspect-video rounded-none sm:mx-0 sm:rounded-lg md:order-last" />
      <div className="space-y-4">
        <div className="flex gap-4">
          <Skeleton className="aspect-2/3 w-24 shrink-0 self-start sm:w-32" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-8 w-4/5 lg:h-10" />
            <Skeleton className="h-5 w-full max-w-xs" />
            <Skeleton className="h-5 w-1/2 max-w-40" />
            <div className="flex flex-wrap gap-2">
              <Repeated count={GENRE_COUNT} className="h-7 w-18 rounded-full" />
            </div>
          </div>
        </div>
        <div className="grid max-w-md grid-cols-4 gap-2">
          <Repeated count={MARK_COUNT} className="h-14" />
        </div>
      </div>
    </div>
    <Skeleton className="h-28 w-full max-w-prose" />
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      <div className="space-y-3">
        <Skeleton className="h-7 w-56" />
        <div className="space-y-1.5">
          <Repeated count={SERVICE_COUNT} className="h-12 w-full" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="aspect-video w-full max-w-3xl rounded-lg" />
      </div>
    </div>
  </div>
);
