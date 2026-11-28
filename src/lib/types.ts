/** Shapes shared by API routes and client pages. Never includes tokens of other players, except linkToken in the host view. */

export type RoomSettings = {
  eventName: string;
  hostPlays: boolean;
  budget?: { amount: number; currency: string } | null;
  wishlistDue?: string | null;
  exchangeDate?: string | null;
  note?: string | null;
};

export type PublicRoom = {
  id: string;
  code: string;
  gameType: string;
  eventName: string;
  status: "lobby" | "drawn";
  joinable: boolean;
  playerCount: number;
  createdAt: string;
  expiresAt: string;
};

export type PublicPlayer = { id: string; name: string; avatar: string; isManual: boolean; isHost: boolean };

/** What every player may see of the host's settings. */
export type PublicSettings = Pick<RoomSettings, "budget" | "wishlistDue" | "exchangeDate" | "note">;

/** match: who this player gives to; only present once names are drawn. */
/** One wishlist item. Exactly up to 3 per player. */
export type WishItem = { title: string; url: string | null; note: string | null };

export type PlayerView = {
  me: PublicPlayer;
  room: PublicRoom;
  players: PublicPlayer[];
  details: PublicSettings;
  match: PublicPlayer | null;
  wishlist: WishItem[];
  /** The match's wishlist, once names are drawn. */
  matchWishlist: WishItem[] | null;
  /** True after the host's due date: wishlists are read-only. */
  wishlistLocked: boolean;
};

export type HostPlayer = PublicPlayer & { linkSent: boolean; linkToken: string | null; wishlistCount: number };

/** A can't-draw rule: a can't draw b (and b can't draw a when both). */
export type HostRule = { a: string; b: string; both: boolean };

export type HostView = { room: PublicRoom & { settings: RoomSettings }; players: HostPlayer[]; rules: HostRule[] };

export type ApiError = { error: string };
