import { type SubmitEvent, useId, useState } from "react";
import { FieldError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Invite, parsePastedInvite } from "@/lib/share-links";

export const JoinFamilyForm = ({
  onInvite,
}: {
  readonly onInvite: (invite: Invite) => void;
}) => {
  const inputId = useId();
  const errorId = useId();
  const [link, setLink] = useState("");
  const [hasError, setHasError] = useState(false);

  const join = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const invite = parsePastedInvite(link);
    if (invite) onInvite(invite);
    else setHasError(true);
  };

  return (
    <form onSubmit={join} noValidate className="space-y-2">
      <Label htmlFor={inputId}>Invite link</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          value={link}
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste the link that you received"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          onChange={({ target }) => {
            setLink(target.value);
            setHasError(false);
          }}
        />
        <Button type="submit" disabled={link.trim() === ""}>
          Join family
        </Button>
      </div>
      {hasError && (
        <FieldError id={errorId}>
          This is not a valid invite link. Copy the whole link again.
        </FieldError>
      )}
    </form>
  );
};
