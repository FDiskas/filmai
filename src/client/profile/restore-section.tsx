import { type ChangeEvent, type SubmitEvent, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { FileField } from "@/components/file-field";
import { Panel } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loadPairing, takePairingCode } from "@/lib/pairing";
import {
  clearLinkSecret,
  parseRecoveryFile,
  parseRecoveryLink,
  parseRecoveryPhrase,
  type RecoveryData,
} from "@/lib/share-links";
import { restoreProfile } from "./restore.ts";

const showError = (error: unknown): void => {
  toast.error(error instanceof Error ? error.message : String(error));
};

const restoreAndNotify = async (
  readData: () => RecoveryData | Promise<RecoveryData>,
): Promise<void> => {
  try {
    await restoreProfile(await readData());
    toast.success("The profile is open on this device.");
  } catch (error) {
    showError(error);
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

  // Has no cleanup: Strict Mode runs it twice, and only the first run gets the one-time code.
  useEffect(() => {
    const code = takePairingCode();
    if (code !== null) void loadPairing(code).then(setScanned, showError);
  }, []);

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
    <Panel title="Open an existing profile here">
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
        <Input id={phraseId} name="phrase" required autoComplete="off" spellCheck={false} />
        <Button type="submit">Open profile</Button>
      </form>
      <div className="space-y-2">
        <Label htmlFor={fileId}>Recovery file</Label>
        <FileField
          id={fileId}
          accept="application/json,.json"
          onChange={restoreFile}
        />
      </div>
    </Panel>
  );
};
