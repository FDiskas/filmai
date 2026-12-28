import { cn } from "cn";
import {
  BookmarkIcon,
  CheckIcon,
  EyeIcon,
  type LucideIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Opinion } from "@/evolu/schema";
import { confirmMarkChange } from "./confirm-mark.ts";
import { EMPTY_MARK, type MarkChange, type MarkState } from "./mark.ts";

interface MarkOption {
  readonly label: string;
  readonly icon: LucideIcon;
  readonly isSelected: (mark: MarkState) => boolean;
  readonly toggle: (mark: MarkState) => MarkChange;
}

/** A second tap on the same opinion takes it back. */
const createOpinionOption = (
  opinion: Opinion,
  look: Pick<MarkOption, "label" | "icon">,
): MarkOption => ({
  ...look,
  isSelected: (mark) => mark.opinion === opinion,
  toggle: (mark) => ({
    opinion: mark.opinion === opinion ? EMPTY_MARK.opinion : opinion,
  }),
});

const MARK_OPTIONS: readonly MarkOption[] = [
  {
    label: "Watch list",
    icon: BookmarkIcon,
    isSelected: ({ isOnWatchList }) => isOnWatchList,
    toggle: ({ isOnWatchList }) => ({ isOnWatchList: !isOnWatchList }),
  },
  {
    label: "Watched",
    icon: EyeIcon,
    isSelected: ({ isWatched }) => isWatched,
    toggle: ({ isWatched }) => ({ isWatched: !isWatched }),
  },
  createOpinionOption("liked", { label: "Like", icon: ThumbsUpIcon }),
  createOpinionOption("disliked", { label: "Dislike", icon: ThumbsDownIcon }),
];

export const MarkControls = ({
  label,
  mark,
  onChange,
}: {
  readonly label: string;
  readonly mark: MarkState;
  readonly onChange: (change: MarkChange) => void;
}) => (
  <div role="group" aria-label={label} className="grid max-w-md grid-cols-4 gap-2">
    {MARK_OPTIONS.map(({ label: optionLabel, icon: Icon, isSelected, toggle }) => {
      const isPressed = isSelected(mark);
      // A selected mark differs in color and icon, so it does not depend on color alone.
      const ShownIcon = isPressed ? CheckIcon : Icon;
      return (
        <Button
          key={optionLabel}
          variant={isPressed ? "default" : "secondary"}
          aria-pressed={isPressed}
          onClick={() => {
            const change = toggle(mark);
            onChange(change);
            confirmMarkChange(change, { previous: mark, onUndo: () => onChange(mark) });
          }}
          className="h-14 flex-col gap-1 px-1 text-xs"
        >
          <ShownIcon
            aria-hidden
            strokeWidth={isPressed ? 3 : 2}
            className={cn("size-5", isPressed && "animate-in zoom-in-50")}
          />
          {optionLabel}
        </Button>
      );
    })}
  </div>
);
