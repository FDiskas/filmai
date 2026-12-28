import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeading, Panel } from "@/components/page-states";
import { SavedMessage } from "@/components/form-message";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APP_NAME } from "@/lib/app-name";
import { getRegionName } from "@/lib/region-name";
import { orpc } from "@/lib/rpc";
import { useProfile, useUpdateProfile } from "@/profile/profile";
import { DeviceProfiles } from "@/profile/device-profiles";
import { LinkedProfileDialog } from "@/profile/linked-profile-dialog";
import { NameField } from "@/profile/name-field";
import { RecoverySection } from "@/profile/recovery-section";
import { RestoreSection } from "@/profile/restore-section";
import { StartOverSection } from "@/profile/start-over-section";
import { SyncStatus } from "@/profile/sync-status";

const RegionField = () => {
  const inputId = useId();
  const { region } = useProfile();
  const updateProfile = useUpdateProfile();
  const [isSaved, setIsSaved] = useState(false);
  const { data: regions = [] } = useQuery(orpc.catalog.regions.queryOptions());
  const isListed = regions.some(({ code }) => code === region);
  const options = isListed
    ? regions
    : [{ code: region, name: getRegionName(region) }, ...regions];
  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>Country</Label>
      <Select
        value={region}
        onValueChange={(code) => {
          updateProfile({ region: code });
          setIsSaved(true);
        }}
      >
        <SelectTrigger id={inputId} className="w-full">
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
      <SavedMessage>{isSaved && "Country saved"}</SavedMessage>
      <p className="text-sm text-muted-foreground">
        {APP_NAME} shows only films that you can watch in this country.
      </p>
    </div>
  );
};

export const SettingsPage = () => (
  <div className="max-w-2xl space-y-4">
    <PageHeading title="Settings">Changes are saved automatically.</PageHeading>
    <Panel title="Profile">
      <div className="max-w-md space-y-4">
        <NameField />
        <RegionField />
        <SyncStatus />
      </div>
    </Panel>
    <RecoverySection />
    <RestoreSection />
    <DeviceProfiles />
    <StartOverSection />
    <LinkedProfileDialog />
  </div>
);
