const REGIONS_BY_CURRENCY: Readonly<Record<string, readonly string[]>> = {
  AUD: ["AU"],
  BRL: ["BR"],
  CAD: ["CA"],
  CHF: ["CH"],
  CZK: ["CZ"],
  DKK: ["DK"],
  EUR: [
    "AT", "BE", "BG", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR",
    "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
  ],
  GBP: ["GB"],
  HUF: ["HU"],
  INR: ["IN"],
  JPY: ["JP"],
  KRW: ["KR"],
  MXN: ["MX"],
  NOK: ["NO"],
  NZD: ["NZ"],
  PLN: ["PL"],
  RON: ["RO"],
  SEK: ["SE"],
  TRY: ["TR"],
  USD: ["US"],
  ZAR: ["ZA"],
};

/** Watchmode sends prices in the currency of the region, but it does not name the currency. */
export const getRegionCurrency = (region: string): string | null =>
  Object.keys(REGIONS_BY_CURRENCY).find((currency) =>
    REGIONS_BY_CURRENCY[currency]?.includes(region),
  ) ?? null;
