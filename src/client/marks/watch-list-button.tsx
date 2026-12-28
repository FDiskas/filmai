import type { Film } from "@shared/film";
import { cn } from "cn";
import { BookmarkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmMarkChange } from "./confirm-mark.ts";
import { usePersonalMark, useSetPersonalMark } from "./personal-marks.tsx";

const useWatchListToggle = (filmId: number) => {
  const { isOnWatchList } = usePersonalMark(filmId);
  const setMark = useSetPersonalMark();
  const toggle = (): void => {
    const change = { isOnWatchList: !isOnWatchList };
    setMark(filmId, change);
    confirmMarkChange(change, { onUndo: () => setMark(filmId, { isOnWatchList }) });
  };
  return { isOnWatchList, toggle };
};

/** A filled bookmark is on the watch list, so the state does not depend on color alone. */
const WatchListIcon = ({ isOnWatchList }: { readonly isOnWatchList: boolean }) => (
  <BookmarkIcon aria-hidden className={cn("size-5", isOnWatchList && "fill-current")} />
);

/** For film cards, where a label does not fit. */
export const WatchListIconButton = ({
  film,
  className,
}: {
  readonly film: Film;
  readonly className?: string;
}) => {
  const { isOnWatchList, toggle } = useWatchListToggle(film.id);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isOnWatchList}
      aria-label={`Watch list: ${film.title}`}
      onClick={toggle}
      className={cn("text-muted-foreground aria-pressed:text-primary", className)}
    >
      <WatchListIcon isOnWatchList={isOnWatchList} />
    </Button>
  );
};

export const WatchListButton = ({ film }: { readonly film: Film }) => {
  const { isOnWatchList, toggle } = useWatchListToggle(film.id);
  return (
    <Button variant="secondary" aria-pressed={isOnWatchList} onClick={toggle}>
      <WatchListIcon isOnWatchList={isOnWatchList} />
      Watch list
    </Button>
  );
};
