import { useEffect, useState } from "react";
import { toast } from "sonner";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { createPairing, type Pairing } from "@/lib/pairing";
import type { RecoveryData } from "@/lib/share-links";

const SECOND_MS = 1000;
const SECONDS_PER_MINUTE = 60;

const formatDuration = (seconds: number): string =>
  `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;

const useSecondsLeft = (expiresAt: number): number => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((expiresAt - now) / SECOND_MS));
};

export const TimedQrCode = ({ link, expiresAt }: Pairing) => {
  const secondsLeft = useSecondsLeft(expiresAt);
  if (secondsLeft === 0) return <p className="text-sm">This QR code has expired.</p>;
  return (
    <>
      <QrCode text={link} label="QR code that opens this profile" />
      <p className="text-sm text-muted-foreground tabular-nums">
        Works one time. Expires in {formatDuration(secondsLeft)}.
      </p>
    </>
  );
};

/** The profile secret goes to the server only after a click, not when the page opens. */
export const PairingCode = ({ data }: { readonly data: RecoveryData }) => {
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const showNewCode = async (): Promise<void> => {
    setIsLoading(true);
    try {
      setPairing(await createPairing(data));
    } catch {
      toast.error("The QR code could not be created. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {pairing && <TimedQrCode key={pairing.link} {...pairing} />}
      <Button variant="secondary" disabled={isLoading} onClick={() => void showNewCode()}>
        {pairing ? "Create new QR code" : "Show QR code"}
      </Button>
    </>
  );
};
