import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { TimedQrCode } from "./pairing-code.tsx";

const NOW = Date.parse("2026-01-01T12:00:00Z");
const LINK = "https://films.example/settings?pair=A7K9M2";

const render = (millisecondsLeft: number): string =>
  renderToStaticMarkup(<TimedQrCode link={LINK} expiresAt={NOW + millisecondsLeft} />);

beforeEach(() => {
  setSystemTime(NOW);
});
afterEach(() => {
  setSystemTime();
});

test.each([
  [120_000, "2:00"],
  [61_000, "1:01"],
  [1, "0:01"],
])("with %d ms left the QR code shows %s", (millisecondsLeft, countdown) => {
  const html = render(millisecondsLeft);
  expect(html).toContain("<svg");
  expect(html).toContain(`Expires in ${countdown}.`);
});

test.each([0, -1_000])("with %d ms left the QR code is gone", (millisecondsLeft) => {
  const html = render(millisecondsLeft);
  expect(html).not.toContain("<svg");
  expect(html).toContain("This QR code has expired.");
});
