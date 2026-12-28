import { implement } from "@orpc/server";
import { type CatalogStatus, contract } from "@shared/contract.ts";
import type { RegionService } from "../catalog/region-service.ts";
import type { Cooldown } from "../films/cooldown.ts";
import type { FilmService } from "../films/film-service.ts";
import type { PartRefresher } from "../films/part-refresher.ts";

export interface RouterDependencies {
  readonly films: FilmService;
  readonly refresher: PartRefresher;
  readonly cooldown: Cooldown;
  readonly regions: RegionService;
  readonly getStatus: () => CatalogStatus;
}

export const createRouter = ({
  films,
  refresher,
  cooldown,
  regions,
  getStatus,
}: RouterDependencies) => {
  const procedures = implement(contract);

  return procedures.router({
    catalog: {
      list: procedures.catalog.list.handler(({ input }) => ({
        films: films.listCatalog(input.region),
      })),
      status: procedures.catalog.status.handler(getStatus),
      regions: procedures.catalog.regions.handler(() => regions.list()),
    },
    films: {
      get: procedures.films.get.handler(({ input }) =>
        films.get(input.id, input.region),
      ),
      getMany: procedures.films.getMany.handler(({ input }) =>
        films.getMany(input.ids, input.region),
      ),
      refreshPart: procedures.films.refreshPart.handler(({ input }) => {
        cooldown.start(`${input.id}:${input.part}`);
        return refresher.refresh(input);
      }),
      search: procedures.films.search.handler(({ input }) =>
        films.search(input.query, input.region),
      ),
    },
  });
};

export type Router = ReturnType<typeof createRouter>;
