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

export type PlayerView = { me: PublicPlayer; room: PublicRoom; players: PublicPlayer[] };

export type HostPlayer = PublicPlayer & { linkSent: boolean; linkToken: string | null };

export type HostView = { room: PublicRoom & { settings: RoomSettings }; players: HostPlayer[] };

export type ApiError = { error: string };
