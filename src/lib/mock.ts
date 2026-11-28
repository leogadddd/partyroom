/**
 * Mock data for the clickable design prototype. Nothing here talks to a server;
 * it will be replaced by Supabase-backed routes in the next phase.
 */

export type Player = {
  id: string;
  name: string;
  avatar: string;
  isManual: boolean;
  isHost?: boolean;
  linkSent: boolean;
  wishlist: number; // 0-3 items filled
};

export type Exclusion = { id: string; a: string; b: string; both: boolean };

export type WishItem = { title: string; url?: string; note?: string };

export const ROOM = {
  code: "BELL-42",
  eventName: "Friendsmas 2026",
  budget: { amount: 30, currency: "USD" },
  wishlistDue: "2026-12-15T20:00:00",
  exchangeDate: "2026-12-20",
  note: "Wrap it in red! Bring it to Ana's by 7pm.",
  hostPlays: true,
  createdAt: "2026-11-28T10:00:00",
  expiresAt: "2026-12-28T10:00:00",
};

export const PLAYERS: Player[] = [
  { id: "p1", name: "Ana", avatar: "bunny", isManual: false, isHost: true, linkSent: true, wishlist: 3 },
  { id: "p2", name: "Ben", avatar: "bear", isManual: false, linkSent: true, wishlist: 3 },
  { id: "p3", name: "Carla", avatar: "fox", isManual: false, linkSent: true, wishlist: 2 },
  { id: "p4", name: "Dev", avatar: "penguin", isManual: false, linkSent: true, wishlist: 3 },
  { id: "p5", name: "Emi", avatar: "cat", isManual: false, linkSent: true, wishlist: 0 },
  { id: "p6", name: "Grandma Rosa", avatar: "santa", isManual: true, linkSent: true, wishlist: 3 },
  { id: "p7", name: "Uncle Gus", avatar: "reindeer", isManual: true, linkSent: false, wishlist: 0 },
  { id: "p8", name: "Hana", avatar: "panda", isManual: false, linkSent: true, wishlist: 1 },
];

/** Players that "join live" in the lobby demo, one every few seconds. */
export const LATE_JOINERS: Player[] = [
  { id: "p9", name: "Iggy", avatar: "frog", isManual: false, linkSent: true, wishlist: 0 },
  { id: "p10", name: "June", avatar: "chick", isManual: false, linkSent: true, wishlist: 0 },
  { id: "p11", name: "Kofi", avatar: "lion", isManual: false, linkSent: true, wishlist: 0 },
];

export const EXCLUSIONS: Exclusion[] = [
  { id: "x1", a: "p1", b: "p2", both: true },
  { id: "x2", a: "p6", b: "p7", both: false },
];

export const MY_WISHLIST: WishItem[] = [
  { title: "Fuzzy winter socks", note: "Size M, anything with stripes" },
  { title: "Paperback: a cozy mystery", url: "https://example.com/book" },
  { title: "", url: "", note: "" },
];

export const MATCH = {
  player: PLAYERS[2], // Carla
  wishlist: [
    { title: "Pottery class voucher", note: "Weekend slots work best", url: "https://example.com/pottery" },
    { title: "Matcha whisk set", url: "https://example.com/matcha" },
    { title: "Big fluffy scarf", note: "Mustard or forest green, please!" },
  ] as WishItem[],
};

export const GAMES = [
  { id: "santa", name: "Secret Santa", blurb: "Draw names, share wishlists", tile: "bg-pink", avatar: "santa", live: true },
  { id: "coin", name: "Coin toss", blurb: "Heads or tails", tile: "bg-butter", avatar: "hamster", live: false },
  { id: "dice", name: "Dice", blurb: "d4 to d20", tile: "bg-sky", avatar: "penguin", live: false },
  { id: "picker", name: "Random picker", blurb: "Pick names, split teams", tile: "bg-mint", avatar: "frog", live: false },
  { id: "wheel", name: "Spin the wheel", blurb: "Up to 20 slices", tile: "bg-lilac", avatar: "cat", live: false },
  { id: "score", name: "Scoreboard", blurb: "Live on every phone", tile: "bg-peach", avatar: "bear", live: false },
  { id: "tod", name: "Truth or Dare", blurb: "Family to party decks", tile: "bg-pink", avatar: "fox", live: false },
  { id: "mafia", name: "Mafia", blurb: "Secret roles + narrator", tile: "bg-sky", avatar: "raccoon", live: false },
] as const;

export const HOST_LINK = "https://partyroom.app/h/9xK2-mock-host-token";
export const playerLink = (id: string) => `https://partyroom.app/p/${id}-mock-token`;

/* ---------- formatting ---------- */

export function fmtDate(iso: string, withTime = false) {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function money(b: { amount: number; currency: string }) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: b.currency, maximumFractionDigits: 0 }).format(b.amount);
}
