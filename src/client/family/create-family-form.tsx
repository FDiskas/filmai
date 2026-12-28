import { NonEmptyTrimmedString100 } from "@evolu/common";
import { type SubmitEvent, useId, useState } from "react";
import { FieldError } from "@/components/form-message";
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
  const errorId = useId();
  const evolu = useEvolu();
  const { name: memberName } = useProfile();
  const [familyName, setFamilyName] = useState("");
  const [isTouched, setIsTouched] = useState(false);
  const isValid = NonEmptyTrimmedString100.is(familyName.trim());
  const hasError = isTouched && !isValid;

  const create = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!isValid) return;
    createFamily(evolu, { family: familyName.trim(), member: memberName });
    onCreated();
  };

  return (
    <form onSubmit={create} noValidate className="space-y-2">
      <Label htmlFor={inputId}>Name of the family</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          value={familyName}
          maxLength={MAX_NAME_LENGTH}
          placeholder="For example, Home"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          onChange={({ target }) => {
            setFamilyName(target.value);
            setIsTouched(true);
          }}
          onBlur={() => setIsTouched(true)}
        />
        <Button type="submit" disabled={!isValid}>
          Create family
        </Button>
      </div>
      {hasError && <FieldError id={errorId}>Enter a name to create the family.</FieldError>}
    </form>
  );
};
