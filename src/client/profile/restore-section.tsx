import { type ChangeEvent, type SubmitEvent, useId } from "react";
import { FileField } from "@/components/file-field";
import { Panel } from "@/components/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseRecoveryFile, parseRecoveryPhrase } from "@/lib/share-links";
import { restoreAndNotify } from "./restore-and-notify.ts";

export const RestoreSection = () => {
  const phraseId = useId();
  const fileId = useId();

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
