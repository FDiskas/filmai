import { useState } from "react";
import { PencilIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { type FamilyConnection, renameFamily } from "./family-actions.ts";
import { FamilyNameForm } from "./family-name-form.tsx";

export const RenameFamilyButton = ({
  name,
  connection,
}: {
  readonly name: string;
  readonly connection: FamilyConnection;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const rename = (newName: string): void => {
    setIsOpen(false);
    if (newName === name) return;
    renameFamily(connection, newName);
    toast.success("The family has a new name.");
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <PencilIcon aria-hidden />
          Rename
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename the family</DialogTitle>
          <DialogDescription>All members see the new name.</DialogDescription>
        </DialogHeader>
        <FamilyNameForm initialName={name} submitLabel="Save" onSubmit={rename} />
      </DialogContent>
    </Dialog>
  );
};
