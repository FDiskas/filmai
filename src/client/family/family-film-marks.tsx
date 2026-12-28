import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkControls } from "@/marks/mark-controls";
import { EMPTY_MARK, type MarkState } from "@/marks/mark";
import { useActiveFamily } from "./family-context.tsx";
import {
  deleteFamilyMark,
  useFamilyMarks,
  useSetFamilyMark,
} from "./family-marks.ts";
import { canEditFamilyMarks } from "./permissions.ts";

export const describeMark = (mark: MarkState): string =>
  [
    mark.isWatched && "watched",
    mark.opinion !== "neutral" && mark.opinion,
    mark.isOnWatchList && "on the watch list",
  ]
    .filter(Boolean)
    .join(", ");

export const FamilyFilmMarks = ({ filmId }: { readonly filmId: number }) => {
  const family = useActiveFamily();
  const setFamilyMark = useSetFamilyMark();
  const marks = useFamilyMarks().filter((mark) => mark.filmId === filmId);
  if (!family) return null;

  const { workspace, connection } = family;
  const canEdit = canEditFamilyMarks(workspace.self);
  const ownMark =
    marks.find(({ member }) => member.id === workspace.self.id) ?? EMPTY_MARK;
  const otherMarks = marks.filter(({ member }) => member.id !== workspace.self.id);

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Shared with {workspace.name}</h2>
      {canEdit && (
        <MarkControls
          label={`My marks in ${workspace.name}`}
          mark={ownMark}
          onChange={(change) => setFamilyMark(filmId, change)}
        />
      )}
      {otherMarks.length > 0 && (
        <ul className="space-y-1">
          {otherMarks.map((mark) => (
            <li key={mark.member.id} className="flex items-center gap-2">
              <span>
                <strong className="font-semibold">{mark.member.name}</strong>:{" "}
                {describeMark(mark)}
              </span>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove the shared marks of ${mark.member.name} for this film`}
                  onClick={() => deleteFamilyMark(connection, mark.member.id, filmId)}
                >
                  <XIcon aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {otherMarks.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No other member has marked this film yet.
        </p>
      )}
    </section>
  );
};
