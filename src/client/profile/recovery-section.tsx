import { useState } from "react";
import { DownloadIcon, TriangleAlertIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { useEvolu } from "@/evolu/app";
import { useFamily } from "@/family/family-context";
import { createRecoveryFile, createRecoveryLink, type RecoveryData } from "@/lib/share-links";

const RECOVERY_FILE_NAME = "filmai-recovery.json";

const download = (file: Blob): void => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = RECOVERY_FILE_NAME;
  link.click();
  URL.revokeObjectURL(url);
};

const RecoveryMethods = ({ data }: { readonly data: RecoveryData }) => (
  <div className="space-y-6">
    <div className="space-y-2">
      <h3 className="font-sans font-semibold">QR code</h3>
      <p className="text-sm text-muted-foreground">
        Scan it with the camera of the new device.
      </p>
      <QrCode text={createRecoveryLink(data)} label="QR code that opens this profile" />
    </div>
    <div className="space-y-2">
      <h3 className="font-sans font-semibold">Recovery phrase</h3>
      <p className="max-w-prose rounded-md bg-secondary p-3 font-mono text-sm select-all">
        {data.profileMnemonic}
      </p>
      <CopyButton text={data.profileMnemonic} label="Copy phrase" />
    </div>
    <div className="space-y-2">
      <h3 className="font-sans font-semibold">Recovery file</h3>
      <Button variant="secondary" onClick={() => download(createRecoveryFile(data))}>
        <DownloadIcon aria-hidden />
        Download recovery file
      </Button>
    </div>
  </div>
);

export const RecoverySection = () => {
  const [isShown, setIsShown] = useState(false);
  const { appOwner } = useEvolu();
  const family = useFamily();
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Use this profile on another device</h2>
      <p className="flex max-w-prose gap-3 rounded-md border border-rating/50 p-3">
        <TriangleAlertIcon className="mt-0.5 size-5 shrink-0 text-rating" aria-hidden />
        <span>
          Anyone who has the QR code, the phrase, or the file can open your profile and
          your family workspace. The file has no password. Without one of them, nobody can
          restore a lost profile.
        </span>
      </p>
      {isShown ? (
        <RecoveryMethods
          data={{
            profileMnemonic: appOwner.mnemonic,
            familyMnemonic: family.type === "none" ? null : family.connection.mnemonic,
          }}
        />
      ) : (
        <Button onClick={() => setIsShown(true)}>Show recovery options</Button>
      )}
    </section>
  );
};
