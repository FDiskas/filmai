import type { Film } from "@shared/film";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { FilmCard } from "./film-card.tsx";

/** Leaves the last visible film on the screen after a scroll step. */
const SCROLL_STEP = 0.8;
/** Browsers round scroll positions, so the end can be off by a pixel. */
const ROUNDING_TOLERANCE_PX = 2;

const useRowScroll = (rowRef: RefObject<HTMLDivElement | null>) => {
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  const update = useCallback((): void => {
    const row = rowRef.current;
    if (!row) return;
    const end = row.scrollWidth - row.clientWidth - ROUNDING_TOLERANCE_PX;
    const back = row.scrollLeft > ROUNDING_TOLERANCE_PX;
    const forward = row.scrollLeft < end;
    setCanScroll((previous) =>
      previous.back === back && previous.forward === forward
        ? previous
        : { back, forward },
    );
  }, [rowRef]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => observer.disconnect();
  }, [rowRef, update]);

  const scroll = (direction: 1 | -1): void => {
    const row = rowRef.current;
    row?.scrollBy({
      left: direction * row.clientWidth * SCROLL_STEP,
      behavior: "smooth",
    });
  };

  return { canScroll, update, scroll };
};

export const FilmRow = ({
  title,
  films,
  totalCount,
  href,
}: {
  readonly title: string;
  readonly films: readonly Film[];
  readonly totalCount?: number;
  /** The page with all films of this row. */
  readonly href: string;
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const { canScroll, update, scroll } = useRowScroll(rowRef);
  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-semibold">
          <Link
            href={href}
            className="group/title flex min-h-11 items-center gap-1.5 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="truncate">{title}</span>
            <span className="inline-flex shrink-0 items-center font-sans text-sm font-medium text-muted-foreground transition-colors group-hover/title:text-primary">
              <span className="sr-only">, show all </span>
              {totalCount}
              <ChevronRightIcon className="size-4" aria-hidden />
            </span>
          </Link>
        </h2>
        {/* A finger swipes the row, so the arrows are only for wide screens. */}
        <div className="hidden shrink-0 md:flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Scroll ${title} back`}
            disabled={!canScroll.back}
            onClick={() => scroll(-1)}
          >
            <ChevronLeftIcon className="size-6" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Scroll ${title} forward`}
            disabled={!canScroll.forward}
            onClick={() => scroll(1)}
          >
            <ChevronRightIcon className="size-6" aria-hidden />
          </Button>
        </div>
      </div>
      {/* `relative` clips the screen reader texts of the cards. Without it they widen the page. */}
      <div
        ref={rowRef}
        onScroll={update}
        className="no-scrollbar relative -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 sm:-mx-6 sm:scroll-px-6 sm:px-6"
      >
        {films.map((film) => (
          <div key={film.id} className="w-27 shrink-0 snap-start sm:w-36">
            <FilmCard film={film} />
          </div>
        ))}
      </div>
    </section>
  );
};
