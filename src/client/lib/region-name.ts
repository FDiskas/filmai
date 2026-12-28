const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export const getRegionName = (code: string): string =>
  regionNames.of(code) ?? code;
