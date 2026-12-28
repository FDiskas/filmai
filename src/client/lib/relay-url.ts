const META_NAME = "evolu-relay-url";

/** The server writes the relay URL into the page, so one build works for every deployment. */
export const readRelayUrl = (): string => {
  const meta = document.querySelector<HTMLMetaElement>(
    `meta[name="${META_NAME}"]`,
  );
  if (!meta) throw new Error(`The page has no ${META_NAME} meta tag.`);
  return meta.content;
};
