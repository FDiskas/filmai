import type { Film } from "@shared/film";

export interface FilterOption<Id> {
  readonly id: Id;
  readonly name: string;
}

const collectOptions = <Id>(
  options: Iterable<FilterOption<Id>>,
): FilterOption<Id>[] => {
  const namesById = new Map<Id, string>();
  for (const { id, name } of options) namesById.set(id, name);
  return [...namesById]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const getActorOptions = (films: readonly Film[]) =>
  collectOptions(films.flatMap((film) => film.cast));

export const getServiceOptions = (films: readonly Film[]) =>
  collectOptions(
    films.flatMap((film) =>
      film.watchLinks.map(({ serviceId, serviceName }) => ({
        id: serviceId,
        name: serviceName,
      })),
    ),
  );
