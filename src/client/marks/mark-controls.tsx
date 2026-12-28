import {
  BookmarkIcon,
  EyeIcon,
  type LucideIcon,
  MinusIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Opinion } from "@/evolu/schema";
import type { MarkChange, MarkState } from "./mark.ts";

const OPINIONS: readonly { value: Opinion; label: string; icon: LucideIcon }[] =
  [
    { value: "liked", label: "Liked", icon: ThumbsUpIcon },
    { value: "neutral", label: "Neutral", icon: MinusIcon },
    { value: "disliked", label: "Disliked", icon: ThumbsDownIcon },
  ];

// Neutral is the default state, so it must not look like a choice that the user made.
const NEUTRAL_CLASS =
  "aria-checked:bg-accent aria-checked:text-foreground aria-checked:hover:bg-accent";

export const MarkControls = ({
  label,
  mark,
  onChange,
}: {
  readonly label: string;
  readonly mark: MarkState;
  readonly onChange: (change: MarkChange) => void;
}) => (
  <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
    <Button
      variant={mark.isWatched ? "default" : "secondary"}
      aria-pressed={mark.isWatched}
      onClick={() => onChange({ isWatched: !mark.isWatched })}
    >
      <EyeIcon aria-hidden />
      Watched
    </Button>
    <Button
      variant={mark.isOnWatchList ? "default" : "secondary"}
      aria-pressed={mark.isOnWatchList}
      onClick={() => onChange({ isOnWatchList: !mark.isOnWatchList })}
    >
      <BookmarkIcon aria-hidden />
      Watch list
    </Button>
    <div role="radiogroup" aria-label="Opinion" className="flex rounded-md bg-secondary">
      {OPINIONS.map(({ value, label: opinionLabel, icon: Icon }) => (
        <Button
          key={value}
          role="radio"
          aria-checked={mark.opinion === value}
          variant={mark.opinion === value ? "default" : "ghost"}
          className={value === "neutral" ? NEUTRAL_CLASS : undefined}
          onClick={() => onChange({ opinion: value })}
        >
          <Icon aria-hidden />
          {opinionLabel}
        </Button>
      ))}
    </div>
  </div>
);
