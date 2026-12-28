import type { Mnemonic } from "@evolu/common";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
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
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Invite a member</h2>
      <p className="max-w-prose text-muted-foreground">
        Each link works for one person. Send it only to that person, because it gives
        access to the workspace.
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
    </section>
  );
};
