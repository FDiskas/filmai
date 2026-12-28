import { type SubmitEvent, useId, useState } from "react";
import { FieldError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type LinkedInvite, loadPastedInvite } from "@/lib/invite-link";
import { getErrorMessage } from "@/lib/show-error";

export const JoinFamilyForm = ({
  onInvite,
}: {
  readonly onInvite: (invite: LinkedInvite) => void;
}) => {
  const inputId = useId();
  const errorId = useId();
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const join = async (): Promise<void> => {
    setIsLoading(true);
    try {
      onInvite(await loadPastedInvite(link));
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void join();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <Label htmlFor={inputId}>Invite link</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          value={link}
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste the link that you received"
          aria-invalid={error !== null}
          aria-describedby={error !== null ? errorId : undefined}
          onChange={({ target }) => {
            setLink(target.value);
            setError(null);
          }}
        />
        <Button type="submit" disabled={isLoading || link.trim() === ""}>
          Join family
        </Button>
      </div>
      {error !== null && <FieldError id={errorId}>{error}</FieldError>}
    </form>
  );
};
