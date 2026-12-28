import type { Mnemonic } from "@evolu/common";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Panel } from "@/components/page-states";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import type { FamilyRole } from "@/evolu/schema";
import { createInviteLink } from "@/lib/share-links";
import { createInvite, type FamilyConnection } from "./family-actions.ts";

export const InviteSection = ({
  connection,
}: {
  readonly connection: FamilyConnection & { readonly mnemonic: Mnemonic };
}) => {
  const [link, setLink] = useState<string | null>(null);
  const invite = (role: FamilyRole): void =>
    setLink(
      createInviteLink({
        mnemonic: connection.mnemonic,
        inviteId: createInvite(connection, role),
      }),
    );

  return (
    <Panel title="Invite a member">
      <p className="max-w-prose text-sm text-muted-foreground">
        Each link works for one person. Send it only to that person, because it gives
        access to the family.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => invite("editor")}>Invite to edit</Button>
        <Button variant="secondary" onClick={() => invite("readonly")}>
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
