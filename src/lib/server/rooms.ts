import "server-only";
import { isAvatarId } from "@/lib/avatar-ids";
import { normalizeCode, randomCode } from "@/lib/codes";
import type { HostView, PlayerView, PublicRoom, RoomSettings } from "@/lib/types";
import { db, pingRoom } from "./db";
import { hashToken, hostUnsealer, makeRoomKeys, newToken, sealToRoom } from "./tokens";

export const MAX_PLAYERS = 50;
const GAMES = ["santa"] as const;

export class AppError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

/* ---------- validation ---------- */

export function cleanName(input: unknown) {
  if (typeof input !== "string") throw new AppError("name_required", 400);
   
  const name = input.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (!name) throw new AppError("name_required", 400);
  if ([...name].length > 20) throw new AppError("name_too_long", 400);
  return { name, key: name.toLocaleLowerCase("en") };
}

function cleanEventName(input: unknown) {
  const s = typeof input === "string" ? input.replace(/\s+/g, " ").trim() : "";
  if ([...s].length > 40) throw new AppError("event_name_too_long", 400);
  return s || "Secret Santa";
}

function avatarOrThrow(a: unknown) {
  if (!isAvatarId(a)) throw new AppError("bad_avatar", 400);
  return a;
}

const isExpired = (r: { expires_at: string }) => new Date(r.expires_at).getTime() < Date.now();

/* ---------- rooms ---------- */

type RoomRow = {
  id: string;
  code: string;
  game_type: string;
  settings: RoomSettings;
  status: "lobby" | "drawn";
  created_at: string;
  expires_at: string;
  host_pub: string;
  host_priv_enc: string;
};
type PlayerRow = {
  id: string;
  room_id: string;
  name: string;
  avatar: string;
  token_enc: string;
  is_manual: boolean;
  is_host: boolean;
  link_sent: boolean;
  created_at: string;
};

const ROOM_COLS = "id, code, game_type, settings, status, created_at, expires_at, host_pub, host_priv_enc";
const PLAYER_COLS = "id, room_id, name, avatar, token_enc, is_manual, is_host, link_sent, created_at";

export async function createRoom(input: { game?: unknown; eventName?: unknown; hostPlays?: unknown; hostName?: unknown; hostAvatar?: unknown }) {
  const game = GAMES.includes(input.game as (typeof GAMES)[number]) ? (input.game as string) : "santa";
  const hostPlays = input.hostPlays !== false;
  const settings: RoomSettings = { eventName: cleanEventName(input.eventName), hostPlays };
  const host = hostPlays ? { ...cleanName(input.hostName), avatar: avatarOrThrow(input.hostAvatar) } : null;

  const hostToken = newToken();
  const keys = makeRoomKeys(hostToken);
  let room: RoomRow | null = null;
  for (let attempt = 0; attempt < 12 && !room; attempt++) {
    const { data, error } = await db()
      .from("rooms")
      .insert({ code: randomCode(), game_type: game, host_token_hash: hashToken(hostToken), host_pub: keys.pub, host_priv_enc: keys.privEnc, settings })
      .select(ROOM_COLS)
      .single();
    if (!error) room = data as RoomRow;
    else if (error.code !== "23505") throw error; // retry only on code collision
  }
  if (!room) throw new AppError("no_free_code", 503);

  let playerToken: string | null = null;
  if (host) {
    playerToken = newToken();
    const { error } = await db().from("players").insert({
      room_id: room.id,
      name: host.name,
      name_key: host.key,
      avatar: host.avatar,
      token_hash: hashToken(playerToken),
      token_enc: sealToRoom(keys.pub, playerToken),
      is_host: true,
      link_sent: true,
    });
    if (error) {
      await db().from("rooms").delete().eq("id", room.id);
      throw error;
    }
  }
  return { code: room.code, hostToken, playerToken, expiresAt: room.expires_at };
}

async function roomByCode(codeInput: string) {
  const code = normalizeCode(codeInput);
  if (!code) throw new AppError("room_not_found", 404);
  const { data, error } = await db().from("rooms").select(ROOM_COLS).eq("code", code).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError("room_not_found", 404);
  if (isExpired(data as RoomRow)) throw new AppError("room_ended", 410);
  return data as RoomRow;
}

async function playersOf(roomId: string) {
  const { data, error } = await db().from("players").select(PLAYER_COLS).eq("room_id", roomId).order("created_at");
  if (error) throw error;
  return data as PlayerRow[];
}

const publicPlayer = (p: PlayerRow) => ({ id: p.id, name: p.name, avatar: p.avatar, isManual: p.is_manual, isHost: p.is_host });

function publicRoom(r: RoomRow, playerCount: number): PublicRoom {
  return {
    id: r.id,
    code: r.code,
    gameType: r.game_type,
    eventName: r.settings.eventName,
    status: r.status,
    joinable: r.status === "lobby" && playerCount < MAX_PLAYERS,
    playerCount,
    createdAt: r.created_at,
    expiresAt: r.expires_at,
  };
}

export async function getPublicRoom(code: string) {
  const room = await roomByCode(code);
  const { count, error } = await db().from("players").select("id", { count: "exact", head: true }).eq("room_id", room.id);
  if (error) throw error;
  return publicRoom(room, count ?? 0);
}

export async function joinRoom(code: string, input: { name?: unknown; avatar?: unknown }) {
  const room = await roomByCode(code);
  if (room.status !== "lobby") throw new AppError("room_closed", 409);
  const { name, key } = cleanName(input.name);
  const avatar = avatarOrThrow(input.avatar);

  const { count } = await db().from("players").select("id", { count: "exact", head: true }).eq("room_id", room.id);
  if ((count ?? 0) >= MAX_PLAYERS) throw new AppError("room_full", 409);

  const token = newToken();
  const { error } = await db()
    .from("players")
    .insert({ room_id: room.id, name, name_key: key, avatar, token_hash: hashToken(token), token_enc: sealToRoom(room.host_pub, token) });
  if (error) {
    if (error.code === "23505") throw new AppError("name_taken", 409);
    throw error;
  }
  await pingRoom(room.id);
  return { playerToken: token };
}

/* ---------- player view ---------- */

async function playerByToken(token: string) {
  const { data, error } = await db().from("players").select(`${PLAYER_COLS}, rooms!players_room_id_fkey!inner(${ROOM_COLS})`).eq("token_hash", hashToken(token)).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError("player_not_found", 404);
  const { rooms, ...player } = data as unknown as PlayerRow & { rooms: RoomRow };
  if (isExpired(rooms)) throw new AppError("room_ended", 410);
  return { player: player as PlayerRow, room: rooms };
}

export async function getPlayerView(token: string): Promise<PlayerView> {
  const { player, room } = await playerByToken(token);
  const players = await playersOf(room.id);
  return {
    me: publicPlayer(player),
    room: publicRoom(room, players.length),
    players: players.map(publicPlayer),
  };
}

export async function updateMe(token: string, input: { avatar?: unknown }) {
  const { player, room } = await playerByToken(token);
  const avatar = avatarOrThrow(input.avatar);
  const { error } = await db().from("players").update({ avatar }).eq("id", player.id);
  if (error) throw error;
  await pingRoom(room.id);
}

/* ---------- host view ---------- */

async function roomByHostToken(token: string) {
  const { data, error } = await db().from("rooms").select(ROOM_COLS).eq("host_token_hash", hashToken(token)).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError("host_not_found", 404);
  if (isExpired(data as RoomRow)) throw new AppError("room_ended", 410);
  return data as RoomRow;
}

export async function getHostView(hostToken: string): Promise<HostView> {
  const room = await roomByHostToken(hostToken);
  const players = await playersOf(room.id);
  let unseal: ((s: string) => string) | null = null;
  try {
    unseal = hostUnsealer(hostToken, room.host_priv_enc);
  } catch {
    unseal = null;
  }
  return {
    room: { ...publicRoom(room, players.length), settings: room.settings },
    players: players.map((p) => ({
      ...publicPlayer(p),
      linkSent: p.link_sent,
      // Host can re-share links but never sees matches.
      linkToken: unseal ? safeOpen(unseal, p.token_enc) : null,
    })),
  };
}

function safeOpen(unseal: (s: string) => string, sealed: string) {
  try {
    return unseal(sealed);
  } catch {
    return null;
  }
}

export async function hostUpdatePlayer(hostToken: string, playerId: string, input: { name?: unknown; linkSent?: unknown }) {
  const room = await roomByHostToken(hostToken);
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) {
    if (room.status !== "lobby") throw new AppError("room_closed", 409);
    const { name, key } = cleanName(input.name);
    patch.name = name;
    patch.name_key = key;
  }
  if (typeof input.linkSent === "boolean") patch.link_sent = input.linkSent;
  if (!Object.keys(patch).length) return;
  const { data, error } = await db().from("players").update(patch).eq("id", playerId).eq("room_id", room.id).select("id");
  if (error) {
    if (error.code === "23505") throw new AppError("name_taken", 409);
    throw error;
  }
  if (!data?.length) throw new AppError("player_not_found", 404);
  await pingRoom(room.id);
}

export async function hostRemovePlayer(hostToken: string, playerId: string) {
  const room = await roomByHostToken(hostToken);
  if (room.status !== "lobby") throw new AppError("room_closed", 409);
  const { data, error } = await db().from("players").delete().eq("id", playerId).eq("room_id", room.id).select("id");
  if (error) throw error;
  if (!data?.length) throw new AppError("player_not_found", 404);
  await pingRoom(room.id, "removed");
}

