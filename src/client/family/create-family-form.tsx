import { NonEmptyTrimmedString100 } from "@evolu/common";
import { type SubmitEvent, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEvolu } from "@/evolu/app";
import { useProfile } from "@/profile/profile";
import { createFamily } from "./family-actions.ts";

const MAX_NAME_LENGTH = 100;

export const CreateFamilyForm = ({
  onCreated,
}: {
  readonly onCreated: () => void;
}) => {
  const inputId = useId();
  const evolu = useEvolu();
  const { name } = useProfile();

  const create = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const familyName = String(new FormData(event.currentTarget).get("name")).trim();
    if (!NonEmptyTrimmedString100.is(familyName)) return;
    createFamily(evolu, { family: familyName, member: name });
    onCreated();
  };

  return (
    <form onSubmit={create} className="space-y-3">
      <Label htmlFor={inputId}>Workspace name</Label>
      <div className="flex gap-2">
        <Input id={inputId} name="name" required maxLength={MAX_NAME_LENGTH} />
        <Button type="submit">Create workspace</Button>
      </div>
    </form>
  );
};
