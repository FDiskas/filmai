import { NonEmptyTrimmedString100 } from "@evolu/common";
import { type SubmitEvent, useId, useState } from "react";
import { FieldError } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MAX_NAME_LENGTH = 100;

export const FamilyNameForm = ({
  initialName = "",
  submitLabel,
  onSubmit,
}: {
  readonly initialName?: string;
  readonly submitLabel: string;
  /** Gets a trimmed and valid name. */
  readonly onSubmit: (name: string) => void;
}) => {
  const inputId = useId();
  const errorId = useId();
  const [name, setName] = useState(initialName);
  const [isTouched, setIsTouched] = useState(false);
  const isValid = NonEmptyTrimmedString100.is(name.trim());
  const hasError = isTouched && !isValid;

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isValid) onSubmit(name.trim());
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <Label htmlFor={inputId}>Name of the family</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          placeholder="For example, Home"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          onChange={({ target }) => {
            setName(target.value);
            setIsTouched(true);
          }}
          onBlur={() => setIsTouched(true)}
        />
        <Button type="submit" disabled={!isValid}>
          {submitLabel}
        </Button>
      </div>
      {hasError && <FieldError id={errorId}>Enter a name for the family.</FieldError>}
    </form>
  );
};
