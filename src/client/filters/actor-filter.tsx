import { useId, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FilterOption } from "./filter-options.ts";

/** The list fits into the filter sheet of a small phone. */
const MAX_SUGGESTIONS = 5;

export const ActorFilter = ({
  actors,
  actorId,
  onChange,
}: {
  readonly actors: readonly FilterOption<number>[];
  readonly actorId: number | null;
  readonly onChange: (actorId: number | null) => void;
}) => {
  const inputId = useId();
  const listId = useId();
  const selectedName = actors.find(({ id }) => id === actorId)?.name ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions = useMemo(() => {
    const query = draft?.trim().toLowerCase() ?? "";
    if (query === "") return [];
    return actors
      .filter(({ name }) => name.toLowerCase().includes(query))
      .slice(0, MAX_SUGGESTIONS);
  }, [actors, draft]);
  const isOpen = suggestions.length > 0;

  const choose = (id: number): void => {
    onChange(id);
    setDraft(null);
  };

  const closeEditor = (): void => {
    if (draft?.trim() === "") onChange(null);
    setDraft(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    const active = suggestions[activeIndex];
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const count = Math.max(1, suggestions.length);
      setActiveIndex((index) => (index + step + count) % count);
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      choose(active.id);
    } else if (event.key === "Escape") {
      setDraft(null);
    }
  };

  return (
    <div className="relative col-span-2 min-w-0">
      <Label htmlFor={inputId} className="mb-2">
        Actor
      </Label>
      <Input
        id={inputId}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={isOpen ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        placeholder="Any actor"
        value={draft ?? selectedName}
        onChange={({ target }) => {
          setDraft(target.value);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        onBlur={closeEditor}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Actors"
        hidden={!isOpen}
        className="absolute right-0 z-30 mt-1 w-full min-w-56 rounded-md border bg-popover p-1 shadow-lg"
      >
        {suggestions.map(({ id, name }, index) => (
          <li
            key={id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // Keeps the focus in the input, so its blur does not close the list first.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(id)}
            className="flex min-h-11 cursor-pointer items-center rounded-sm px-2 py-1.5 text-sm hover:bg-accent aria-selected:bg-accent"
          >
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
};
