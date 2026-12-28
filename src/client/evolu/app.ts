import {
  AppName,
  createEvoluApp,
  createQueryBuilder,
  RelayUrlFromString,
} from "@evolu/common";
import { createEvoluBinding } from "@evolu/react";
import { createEvoluDeps } from "@evolu/react-web";
import { createRun } from "@evolu/web";
import { readRelayUrl } from "@/lib/relay-url";
import { Schema } from "./schema.ts";

const deps = createEvoluDeps();

export const run = createRun(deps);
export const { evoluError, syncState } = deps;

export const evoluApp = run.orThrow(
  createEvoluApp(Schema, {
    // The name of the local database. A new name would hide the existing data of the users.
    appName: AppName.orThrow("Filmai"),
    auth: { type: "InstantStart" },
    createFirstAppOwner: true,
    transports: [
      { type: "WebSocket", url: RelayUrlFromString.orThrow(readRelayUrl()) },
    ],
    indexes: (create) => [
      create("familyMarkFilmId").on("familyMark").column("filmId"),
    ],
  }),
);

export const {
  EvoluAppProvider,
  useAppOwners,
  useEvolu,
  useEvoluApp,
  useOwner,
  useOwnerSyncStatus,
  useQuery,
} = createEvoluBinding<Schema>();

export type AppEvolu = ReturnType<typeof useEvolu>;

export const createQuery = createQueryBuilder(Schema);
