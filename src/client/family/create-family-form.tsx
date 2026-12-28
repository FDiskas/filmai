import { useEvolu } from "@/evolu/app";
import { useProfile } from "@/profile/profile";
import { createFamily } from "./family-actions.ts";
import { FamilyNameForm } from "./family-name-form.tsx";

export const CreateFamilyForm = ({
  onCreated,
}: {
  readonly onCreated: () => void;
}) => {
  const evolu = useEvolu();
  const { name: memberName } = useProfile();
  return (
    <FamilyNameForm
      submitLabel="Create family"
      onSubmit={(familyName) => {
        createFamily(evolu, { family: familyName, member: memberName });
        onCreated();
      }}
    />
  );
};
