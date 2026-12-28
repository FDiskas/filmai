import { useId, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import type { FilterOption } from "./filter-options.ts";

const MAX_SUGGESTIONS = 8;

export const ActorFilter = ({
  actors,
  actorId,
  onChange,
}: {
  readonly actors: readonly FilterOption<number>[];
  readonly actorId: number | null;
  readonly onChange: (actorId: number | null) => void;
}) => {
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
    <div className="relative">
      <Input
        role="combobox"
        aria-label="Actor"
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
        className="w-44"
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Actors"
        hidden={!isOpen}
        className="absolute z-30 mt-1 w-64 rounded-md border bg-popover p-1 shadow-lg"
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
            className="cursor-pointer rounded-sm px-2 py-1.5 text-sm hover:bg-accent aria-selected:bg-accent"
          >
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
};
