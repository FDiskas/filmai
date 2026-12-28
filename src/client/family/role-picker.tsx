import { useId } from "react";
import type { FamilyRole } from "@/evolu/schema";

export const ROLE_LABELS: Record<FamilyRole, string> = {
  editor: "Can edit",
  readonly: "Can view",
};

const ROLE_OPTIONS: readonly {
  readonly role: FamilyRole;
  readonly description: string;
}[] = [
  {
    role: "editor",
    description: "Shares films with the family. Can also remove shared marks and members.",
  },
  {
    role: "readonly",
    description: "Sees everything that the family shares, but cannot change it.",
  },
];

export const RolePicker = ({
  legend,
  role: selectedRole,
  isDisabled = false,
  onChange,
}: {
  readonly legend: string;
  readonly role: FamilyRole;
  readonly isDisabled?: boolean;
  readonly onChange: (role: FamilyRole) => void;
}) => {
  const groupName = useId();
  return (
    <fieldset disabled={isDisabled} className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {ROLE_OPTIONS.map(({ role, description }) => (
        <label
          key={role}
          className="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors hover:bg-accent/50 has-checked:border-primary has-checked:bg-accent/50 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name={groupName}
            value={role}
            checked={role === selectedRole}
            onChange={() => onChange(role)}
            className="mt-0.5 size-4 shrink-0 accent-primary outline-none"
          />
          <span className="space-y-0.5 text-sm">
            <span className="block font-medium">{ROLE_LABELS[role]}</span>
            <span className="block text-muted-foreground">{description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
};
