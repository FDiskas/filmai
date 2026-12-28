import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Opinion } from "@/evolu/schema";
import { confirmMarkChange } from "./confirm-mark.ts";
import { EMPTY_MARK, type MarkChange } from "./mark.ts";

/**
 * For films without an opinion. The film leaves the recommendations at once, so the message
 * offers to undo a wrong tap.
 */
export const LikeControls = ({
  filmTitle,
  onChange,
}: {
  readonly filmTitle: string;
  readonly onChange: (change: MarkChange) => void;
}) => {
  const save = (opinion: Opinion): void => {
    const change = { opinion };
    onChange(change);
    confirmMarkChange(change, {
      onUndo: () => onChange({ opinion: EMPTY_MARK.opinion }),
    });
  };
  return (
    <div role="group" aria-label={`Opinion on ${filmTitle}`} className="flex gap-2">
      <Button
        variant="outline"
        aria-label={`Like ${filmTitle}`}
        onClick={() => save("liked")}
        size="icon"
        className="flex-1"
      >
        <ThumbsUpIcon aria-hidden />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Dislike ${filmTitle}`}
        onClick={() => save("disliked")}
        className="flex-1"
      >
        <ThumbsDownIcon aria-hidden />
      </Button>
    </div>
  );
};
