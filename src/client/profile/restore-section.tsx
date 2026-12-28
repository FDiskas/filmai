import { type ChangeEvent, type SubmitEvent, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  clearLinkSecret,
  parseRecoveryFile,
  parseRecoveryLink,
  parseRecoveryPhrase,
  type RecoveryData,
} from "@/lib/share-links";
import { restoreProfile } from "./restore.ts";

const restoreAndNotify = async (
  readData: () => RecoveryData | Promise<RecoveryData>,
): Promise<void> => {
  try {
    await restoreProfile(await readData());
    toast.success("The profile is open on this device.");
  } catch (error) {
    toast.error(error instanceof Error ? error.message : String(error));
  }
};

const ScannedProfile = ({
  data,
  onDone,
}: {
  readonly data: RecoveryData;
  readonly onDone: () => void;
}) => (
  <div className="space-y-3 rounded-md bg-secondary p-4">
    <p>This link contains a profile. Do you want to open it on this device?</p>
    <div className="flex gap-2">
      <Button
        onClick={() => {
          onDone();
          void restoreAndNotify(() => data);
        }}
      >
        Open profile
      </Button>
      <Button variant="ghost" onClick={onDone}>
        Cancel
      </Button>
    </div>
  </div>
);

export const RestoreSection = () => {
  const phraseId = useId();
  const fileId = useId();
  const [scanned, setScanned] = useState(() => parseRecoveryLink(location.hash));

  const restorePhrase = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const phrase = String(new FormData(event.currentTarget).get("phrase"));
    void restoreAndNotify(() => parseRecoveryPhrase(phrase));
  };

  const restoreFile = ({ target }: ChangeEvent<HTMLInputElement>): void => {
    const file = target.files?.[0];
    if (file) void restoreAndNotify(async () => parseRecoveryFile(await file.text()));
    target.value = "";
  };

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Open an existing profile here</h2>
      {scanned && (
        <ScannedProfile
          data={scanned}
          onDone={() => {
            clearLinkSecret();
            setScanned(null);
          }}
        />
      )}
      <form onSubmit={restorePhrase} className="space-y-2">
        <Label htmlFor={phraseId}>Recovery phrase</Label>
        <div className="flex gap-2">
          <Input id={phraseId} name="phrase" required autoComplete="off" spellCheck={false} />
          <Button type="submit">Open profile</Button>
        </div>
      </form>
      <div className="space-y-2">
        <Label htmlFor={fileId}>Recovery file</Label>
        <Input
          id={fileId}
          type="file"
          accept="application/json,.json"
          onChange={restoreFile}
          className="max-w-96"
        />
      </div>
    </section>
  );
};
