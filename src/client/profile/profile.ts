import { NonEmptyTrimmedString100 } from "@evolu/common";
import { DEFAULT_REGION, RegionCode } from "@shared/film";
import { useCallback } from "react";
import { createQuery, useEvolu, useQuery } from "@/evolu/app";
import { PROFILE_ID } from "@/evolu/schema";
import { DEFAULT_NAME } from "./default-name.ts";

const profileQuery = createQuery((db) =>
  db
    .selectFrom("profile")
    .select(["name", "region"])
    .where("id", "=", PROFILE_ID),
);

export interface Profile {
  readonly name: string;
  /** The watch region: only films that are available there are shown. */
  readonly region: string;
}

export const useProfile = (): Profile => {
  const [row] = useQuery(profileQuery);
  const region = RegionCode.safeParse(row?.region);
  return {
    name: row?.name ?? DEFAULT_NAME,
    region: region.success ? region.data : DEFAULT_REGION,
  };
};

/** Null until the user sets a name, or while a restored profile still waits for its data. */
export const useSavedProfileName = (): string | null => {
  const [row] = useQuery(profileQuery);
  return row?.name ?? null;
};

export const useRegion = (): string => useProfile().region;

export const useUpdateProfile = () => {
  const evolu = useEvolu();
  return useCallback(
    (change: Partial<Profile>) => {
      evolu.upsert("profile", {
        id: PROFILE_ID,
        ...(change.name !== undefined && {
          name: NonEmptyTrimmedString100.orThrow(change.name),
        }),
        ...(change.region !== undefined && {
          region: NonEmptyTrimmedString100.orThrow(change.region),
        }),
      });
    },
    [evolu],
  );
};
