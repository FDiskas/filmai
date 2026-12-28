const COMBINING_MARKS = /\p{Diacritic}/gu;
/** English endings such as `'s` stay in the word, but the French `d'une` is two words. */
const SHORT_ENDING_APOSTROPHE = /['’](?=\p{L}{1,2}(?!\p{L}))/gu;
/** The middle dot counts as a diacritic, so it is already gone at this point. */
const HYPHENS = /[-‐‑]/gu;
const WORD = /[\p{L}\p{N}]+/gu;

const normalize = (text: string): string =>
  text
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(SHORT_ENDING_APOSTROPHE, "");

const toWords = (normalizedText: string): string[] =>
  normalizedText.match(WORD) ?? [];

const toCompactTitle = (text: string): string => toWords(normalize(text)).join("");

/** True when the query is the whole title. Case, accents, and punctuation may differ. */
export const isWholeTitle = (title: string, query: string): boolean => {
  const compactQuery = toCompactTitle(query);
  return compactQuery !== "" && toCompactTitle(title) === compactQuery;
};

/** Every searched word must start a word of the title. */
export const isTitleMatch = (title: string, query: string): boolean => {
  const queryWords = toWords(normalize(query));
  if (queryWords.length === 0) return false;
  const normalizedTitle = normalize(title);
  const titleWords = [
    ...toWords(normalizedTitle),
    ...toWords(normalizedTitle.replace(HYPHENS, "")),
  ];
  return queryWords.every((queryWord) =>
    titleWords.some((titleWord) => titleWord.startsWith(queryWord)),
  );
};
