import { NonEmptyTrimmedString100 } from "@evolu/common";
import { useEffect, useId, useRef, useState } from "react";
import { FieldError, SavedMessage } from "@/components/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProfile, useUpdateProfile } from "./profile.ts";

const MAX_NAME_LENGTH = 100;
const SAVE_DELAY_MS = 600;

export const NameField = () => {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { name } = useProfile();
  const updateProfile = useUpdateProfile();
  const [status, setStatus] = useState<"idle" | "saved" | "invalid">("idle");

  // A name from another device must not replace the text while the user types.
  useEffect(() => {
    const input = inputRef.current;
    if (input && input !== document.activeElement) input.value = name;
  }, [name]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const cancelSave = (): void => {
    clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
  };

  const save = (value: string): void => {
    cancelSave();
    const newName = value.trim();
    if (!NonEmptyTrimmedString100.is(newName)) {
      setStatus("invalid");
      return;
    }
    if (newName === name) return;
    updateProfile({ name: newName });
    setStatus("saved");
  };

  // Closing the page does not blur the field, so the name is also saved after a typing pause.
  const scheduleSave = (input: HTMLInputElement): void => {
    cancelSave();
    setStatus("idle");
    saveTimer.current = setTimeout(() => save(input.value), SAVE_DELAY_MS);
  };

  const finishEditing = (input: HTMLInputElement): void => {
    const hasUnsavedText = saveTimer.current !== undefined;
    if (hasUnsavedText) save(input.value);
    else if (status !== "invalid") input.value = name;
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>Name</Label>
      <Input
        ref={inputRef}
        id={inputId}
        defaultValue={name}
        maxLength={MAX_NAME_LENGTH}
        aria-invalid={status === "invalid"}
        aria-describedby={status === "invalid" ? errorId : undefined}
        onChange={({ currentTarget }) => scheduleSave(currentTarget)}
        onBlur={({ currentTarget }) => finishEditing(currentTarget)}
        onKeyDown={({ key, currentTarget }) => {
          if (key === "Enter") save(currentTarget.value);
        }}
      />
      {status === "invalid" && (
        <FieldError id={errorId}>Enter a name. The old name is still saved.</FieldError>
      )}
      <SavedMessage>{status === "saved" && "Name saved"}</SavedMessage>
      <p className="text-sm text-muted-foreground">Your family sees this name.</p>
    </div>
  );
};
