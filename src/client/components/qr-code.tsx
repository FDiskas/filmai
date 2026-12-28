import { create } from "qrcode";
import { useMemo } from "react";

const QUIET_ZONE = 4;

/** Drawn in React, so the secret in the code never enters a cache or an image URL. */
export const QrCode = ({
  text,
  label,
}: {
  readonly text: string;
  readonly label: string;
}) => {
  const { path, size } = useMemo(() => {
    const { modules } = create(text, { errorCorrectionLevel: "L" });
    const cells = Array.from({ length: modules.size ** 2 }, (_, index) => ({
      x: index % modules.size,
      y: Math.floor(index / modules.size),
    }));
    return {
      size: modules.size + QUIET_ZONE * 2,
      path: cells
        .filter(({ x, y }) => modules.get(y, x))
        .map(({ x, y }) => `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`)
        .join(""),
    };
  }, [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="w-full max-w-72 rounded-lg bg-white"
    >
      <path d={path} fill="black" />
    </svg>
  );
};
