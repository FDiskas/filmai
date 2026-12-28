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

export const InviteSection = ({
  connection,
}: {
  readonly connection: FamilyConnection & { readonly mnemonic: Mnemonic };
}) => {
  const [link, setLink] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const invite = async (role: FamilyRole): Promise<void> => {
    setIsLoading(true);
    // An old link has another role, so it must not stay when the new one fails.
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
      <p className="max-w-prose text-sm text-muted-foreground">
        Each link works for one person and for 24 hours. Send it only to that person,
        because it gives access to the family. Our server keeps the family key in memory
        until the person joins or the link expires.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={isLoading} onClick={() => void invite("editor")}>
          Invite to edit
        </Button>
        <Button
          variant="secondary"
          disabled={isLoading}
          onClick={() => void invite("readonly")}
        >
          Invite to view only
        </Button>
      </div>
      {link && (
        <div className="space-y-3">
          <QrCode text={link} label="QR code with the invite link" />
          <CopyButton text={link} label="Copy invite link" />
        </div>
      )}
    </Panel>
  );
};
