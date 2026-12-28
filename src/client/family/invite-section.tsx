import type { Mnemonic } from "@evolu/common";
import { useState } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { Panel } from "@/components/page-states";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import type { FamilyRole } from "@/evolu/schema";
import { createInviteLink } from "@/lib/invite-link";
import { createInvite, type FamilyConnection } from "./family-actions.ts";
import { RolePicker } from "./role-picker.tsx";

export const InviteSection = ({
  connection,
}: {
  readonly connection: FamilyConnection & { readonly mnemonic: Mnemonic };
}) => {
  const [role, setRole] = useState<FamilyRole>("editor");
  const [link, setLink] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const invite = async (): Promise<void> => {
    setIsLoading(true);
    // The old link stays valid, but it must not look like the new one if that fails.
    setLink(null);
    try {
      setLink(
        await createInviteLink({
          mnemonic: connection.mnemonic,
          inviteId: createInvite(connection, role),
        }),
      );
    } catch {
      toast.error("The invite could not be created. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Panel title="Invite a member">
      <RolePicker
        legend="What can the new member do?"
        role={role}
        isDisabled={isLoading}
        onChange={(newRole) => {
          setRole(newRole);
          // The link that is shown gives the old role.
          setLink(null);
        }}
      />
      <Button
        variant={link ? "secondary" : "default"}
        disabled={isLoading}
        onClick={() => void invite()}
      >
        {link ? "Create another link" : "Create invite link"}
      </Button>
      <p className="max-w-prose text-sm text-muted-foreground">
        A link lets one person join, and it expires after 24 hours. Our server keeps the key
        of your family in memory until the person joins or the link expires.
      </p>
      {link && (
        <div className="space-y-3 border-t pt-4">
          <p className="text-sm font-medium">
            Send this link to one person, or let them scan the code.
          </p>
          <QrCode text={link} label="QR code with the invite link" />
          <CopyButton text={link} label="Copy invite link" />
        </div>
      )}
    </Panel>
  );
};
