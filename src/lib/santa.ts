/** Secret Santa settings shared by server validation and client forms. */

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "NZD", "PHP", "SGD", "JPY", "INR", "MXN", "BRL", "ZAR", "CHF", "SEK", "NOK", "DKK", "PLN"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Two players is no secret, but it's handy for trying the draw show locally. */
const MIN_PLAYERS = process.env.NODE_ENV === "production" ? 3 : 2;

export const LIMITS = { note: 200, budgetMax: 1_000_000, minPlayers: MIN_PLAYERS, wishTitle: 60, wishNote: 140, wishUrl: 500, wishes: 3 } as const;

/** http(s) links only, as the PRD asks. Empty is fine (links are optional). */
export function isWishUrl(u: string) {
  if (!u) return true;
  if (!/^https?:\/\//i.test(u) || u.length > LIMITS.wishUrl) return false;
  try {
    const url = new URL(u);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

const REGION_CURRENCY: Record<string, Currency> = {
  US: "USD",
  GB: "GBP",
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  PH: "PHP",
  SG: "SGD",
  JP: "JPY",
  IN: "INR",
  MX: "MXN",
  BR: "BRL",
  ZA: "ZAR",
  CH: "CHF",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
  DE: "EUR",
  FR: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  BE: "EUR",
  IE: "EUR",
  PT: "EUR",
  AT: "EUR",
  FI: "EUR",
  GR: "EUR",
};

/** Best-guess currency for the visitor's browser region. */
export function guessCurrency(locale?: string): Currency {
  try {
    const region = new Intl.Locale(locale ?? navigator.language).maximize().region;
    return (region && REGION_CURRENCY[region]) || "USD";
  } catch {
    return "USD";
  }
}

export function formatMoney(budget: { amount: number; currency: string }, locale?: string) {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: budget.currency, maximumFractionDigits: 0 }).format(budget.amount);
  } catch {
    return `${budget.amount} ${budget.currency}`;
  }
}

export const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
