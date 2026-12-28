import { type ChangeEvent, useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeading } from "@/components/page-states";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NonEmptyTrimmedString100 } from "@evolu/common";
import { getRegionName } from "@/lib/region-name";
import { orpc } from "@/lib/rpc";
import { useProfile, useUpdateProfile } from "@/profile/profile";
import { DeviceProfiles } from "@/profile/device-profiles";
import { RecoverySection } from "@/profile/recovery-section";
import { RestoreSection } from "@/profile/restore-section";
import { SyncStatus } from "@/profile/sync-status";

const MAX_NAME_LENGTH = 100;

const NameField = () => {
  const inputId = useId();
  const { name } = useProfile();
  const updateProfile = useUpdateProfile();
  const save = ({ target }: ChangeEvent<HTMLInputElement>): void => {
    const newName = target.value.trim();
    if (NonEmptyTrimmedString100.is(newName)) updateProfile({ name: newName });
  };
  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>Name</Label>
      <Input
        key={name}
        id={inputId}
        defaultValue={name}
        maxLength={MAX_NAME_LENGTH}
        onBlur={save}
        className="max-w-72"
      />
      <p className="text-sm text-muted-foreground">
        Your family sees this name when you create or join a workspace.
      </p>
    </div>
  );
};

const RegionField = () => {
  const inputId = useId();
  const { region } = useProfile();
  const updateProfile = useUpdateProfile();
  const { data: regions = [] } = useQuery(orpc.catalog.regions.queryOptions());
  const isListed = regions.some(({ code }) => code === region);
  const options = isListed
    ? regions
    : [{ code: region, name: getRegionName(region) }, ...regions];
  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>Watch region</Label>
      <Select value={region} onValueChange={(code) => updateProfile({ region: code })}>
        <SelectTrigger id={inputId} className="w-72 max-w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(({ code, name }) => (
            <SelectItem key={code} value={code}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-sm text-muted-foreground">
        Filmai shows only films that you can watch in this country.
      </p>
    </div>
  );
};

export const SettingsPage = () => (
  <div className="max-w-2xl space-y-12">
    <PageHeading title="Settings" />
    <section className="space-y-6">
      <h2 className="text-xl font-semibold">Profile</h2>
      <NameField />
      <RegionField />
      <SyncStatus />
    </section>
    <RecoverySection />
    <RestoreSection />
    <DeviceProfiles />
  </div>
);
