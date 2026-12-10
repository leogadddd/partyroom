import "server-only";
import { AVATAR_IDS, isAvatarId } from "@/lib/avatar-ids";
import { CURRENCIES, isIsoDate, isWishUrl, LIMITS } from "@/lib/santa";
import { normalizeCode, randomCode } from "@/lib/codes";
import { drawIssues, drawNames } from "@/lib/draw";
import { cleanInput, cryptoRand, play as playTool, TOOL_IDS, ToolError, type ToolPlay } from "@/lib/tools";
import type { HostRule, HostView, TvView, PlayerView, PublicRoom, PublicSettings, RoomSettings, WishItem } from "@/lib/types";
import { db, pingRoom } from "./db";
import { rateLimit } from "./rate-limit";
import { hashToken, hostUnsealer, makeRoomKeys, newToken, safeEqual, sealToRoom } from "./tokens";

export const MAX_PLAYERS = 50;
const GAMES = ["santa", ...TOOL_IDS] as const;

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

  const name = input
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!name) throw new AppError("name_required", 400);
  if ([...name].length > 20) throw new AppError("name_too_long", 400);
  return { name, key: name.toLocaleLowerCase("en") };
}

function cleanEventName(input: unknown, fallback = "Secret Santa") {
  const s = typeof input === "string" ? input.replace(/\s+/g, " ").trim() : "";
  if ([...s].length > 40) throw new AppError("event_name_too_long", 400);
  return s || fallback;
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

export async function createRoom(
  input: { game?: unknown; eventName?: unknown; hostPlays?: unknown; hostName?: unknown; hostAvatar?: unknown; password?: unknown },
  extra: Partial<RoomSettings> = {},
) {
  const game = GAMES.includes(input.game as (typeof GAMES)[number]) ? (input.game as string) : "santa";
  const hostPlays = input.hostPlays !== false;
  const settings: RoomSettings = { ...extra, eventName: cleanEventName(input.eventName, game === "santa" ? "Secret Santa" : "Game night"), hostPlays };
  // Optional join password, set right at creation (also editable later in settings).
  if (input.password !== undefined) settings.password = cleanPassword(input.password);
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
    const { error } = await db()
      .from("players")
      .insert({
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
    locked: !!r.settings.password,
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

/* ---------- room password ---------- */

const PASSWORD_MAX = 32;
// Said out loud at parties, so case and surrounding spaces don't matter.
const normPassword = (s: string) => s.trim().toLocaleLowerCase("en");

function cleanPassword(input: unknown) {
  if (input === null || input === "") return null;
  if (typeof input !== "string") throw new AppError("bad_password", 400);
  const s = input.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!s) return null;
  if ([...s].length > PASSWORD_MAX) throw new AppError("password_too_long", 400);
  return s;
}

/** Throws unless the room is open or the password matches. Guesses are limited per device per room. */
async function checkPassword(room: RoomRow, input: unknown) {
  const pw = room.settings.password;
  if (!pw) return;
  if (!(await rateLimit(`pw:${room.id}`, 15, 600))) throw new AppError("rate_limited", 429);
  if (typeof input !== "string" || !safeEqual(normPassword(input), normPassword(pw))) throw new AppError("wrong_password", 403);
}

/** Join screen asks for the password before name and avatar, so a typo fails fast. */
export async function unlockRoom(code: string, input: { password?: unknown }) {
  const room = await roomByCode(code);
  await checkPassword(room, input.password);
  return { ok: true };
}

export async function joinRoom(code: string, input: { name?: unknown; avatar?: unknown; password?: unknown }) {
  const room = await roomByCode(code);
  if (room.status !== "lobby") throw new AppError("room_closed", 409);
  await checkPassword(room, input.password);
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
    if (error.code === "P0001") throw new AppError("room_closed", 409); // drawn while joining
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

const publicSettings = (s: RoomSettings): PublicSettings => ({
  budget: s.budget ?? null,
  wishlistDue: s.wishlistDue ?? null,
  exchangeDate: s.exchangeDate ?? null,
  note: s.note ?? null,
  play: s.play ?? null,
});

export async function getPlayerView(token: string): Promise<PlayerView> {
  const { player, room } = await playerByToken(token);
  // Independent reads go out together: each one is a full round trip to the database.
  const receiverId = async () => {
    if (room.status !== "drawn") return null;
    // Only this player's own pair is ever read.
    const { data, error } = await db().from("assignments").select("receiver_id").eq("room_id", room.id).eq("giver_id", player.id).maybeSingle();
    if (error) throw error;
    return data ? (data as { receiver_id: string }).receiver_id : null;
  };
  const matchWishlistFor = async (id: string | null) => (id ? wishlistOf(id) : null);
  const pairing = receiverId();
  const [players, wishlist, matchWishlistRaw, rid] = await Promise.all([playersOf(room.id), wishlistOf(player.id), pairing.then(matchWishlistFor), pairing]);
  const receiver = rid ? players.find((p) => p.id === rid) : undefined;
  const match: PlayerView["match"] = receiver ? publicPlayer(receiver) : null;
  const matchWishlist = match ? matchWishlistRaw : null;
  return {
    me: publicPlayer(player),
    room: publicRoom(room, players.length),
    players: players.map(publicPlayer),
    details: publicSettings(room.settings),
    match,
    wishlist,
    matchWishlist,
    wishlistLocked: isWishlistLocked(room),
  };
}

/** A player changes their own look anytime, or their name before the draw (same rule as the host). */
export async function updateMe(token: string, input: { avatar?: unknown; name?: unknown }) {
  const { player, room } = await playerByToken(token);
  const patch: { avatar?: string; name?: string; name_key?: string } = {};
  if (input.avatar !== undefined) patch.avatar = avatarOrThrow(input.avatar);
  if (input.name !== undefined) {
    if (room.status !== "lobby") throw new AppError("room_closed", 409);
    const { name, key } = cleanName(input.name);
    Object.assign(patch, { name, name_key: key });
  }
  if (!Object.keys(patch).length) return;
  const { error } = await db().from("players").update(patch).eq("id", player.id);
  if (error) {
    if (error.code === "23505") throw new AppError("name_taken", 409);
    throw error;
  }
  await pingRoom(room.id);
}

/** Leave before the draw. If it's the host's own seat, the room stops counting them as playing. */
export async function leaveRoom(token: string) {
  const { player, room } = await playerByToken(token);
  if (room.status !== "lobby") throw new AppError("room_closed", 409);
  const { error } = await db().from("players").delete().eq("id", player.id);
  if (error) throw error;
  if (player.is_host) {
    const { error: e2 } = await db().from("rooms").update({ settings: { ...room.settings, hostPlays: false } }).eq("id", room.id);
    if (e2) throw e2;
  }
  await pingRoom(room.id, "removed");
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
  const [players, rules, counts] = await Promise.all([playersOf(room.id), rulesOf(room.id), wishlistCountsForRoom(room.id)]);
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
      // Counts only: the host never sees anyone's wishlist items.
      wishlistCount: counts.get(p.id) ?? 0,
    })),
    rules,
  };
}

/** The TV screen sits where guests can see and touch it, so it gets public data only. */
export async function getTvView(hostToken: string): Promise<TvView> {
  const room = await roomByHostToken(hostToken);
  const players = await playersOf(room.id);
  return { room: publicRoom(room, players.length), players: players.map(publicPlayer), details: publicSettings(room.settings) };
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

/* ---------- Secret Santa setup (lobby) ---------- */

const lobbyOnly = (room: RoomRow) => {
  if (room.status !== "lobby") throw new AppError("room_closed", 409);
};

function cleanText(input: unknown, max: number, code: string) {
  if (input === null || input === undefined) return null;
  if (typeof input !== "string") throw new AppError(code, 400);
  const s = input.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if ([...s].length > max) throw new AppError(code, 400);
  return s || null;
}

/**
 * Update room settings. Event name and "host plays" lock at the draw; budget,
 * dates and the note stay editable afterwards (PRD).
 */
export async function hostUpdateSettings(
  hostToken: string,
  input: {
    eventName?: unknown;
    budget?: unknown;
    wishlistDue?: unknown;
    exchangeDate?: unknown;
    note?: unknown;
    password?: unknown;
    hostPlays?: unknown;
    hostName?: unknown;
    hostAvatar?: unknown;
  },
) {
  const room = await roomByHostToken(hostToken);
  const next: RoomSettings = { ...room.settings };

  if (input.eventName !== undefined && input.eventName !== room.settings.eventName) {
    lobbyOnly(room);
    next.eventName = cleanEventName(input.eventName);
  }
  if (input.budget !== undefined) {
    if (input.budget === null) next.budget = null;
    else {
      const b = input.budget as { amount?: unknown; currency?: unknown };
      const amount = Number(b?.amount);
      if (!Number.isInteger(amount) || amount < 1 || amount > LIMITS.budgetMax) throw new AppError("bad_budget", 400);
      if (!CURRENCIES.includes(b.currency as (typeof CURRENCIES)[number])) throw new AppError("bad_budget", 400);
      next.budget = { amount, currency: b.currency as string };
    }
  }
  if (input.wishlistDue !== undefined) {
    if (input.wishlistDue === null || input.wishlistDue === "") next.wishlistDue = null;
    else {
      const t = typeof input.wishlistDue === "string" ? Date.parse(input.wishlistDue) : NaN;
      if (Number.isNaN(t)) throw new AppError("bad_date", 400);
      next.wishlistDue = new Date(t).toISOString();
    }
  }
  if (input.exchangeDate !== undefined) {
    if (input.exchangeDate === null || input.exchangeDate === "") next.exchangeDate = null;
    else if (typeof input.exchangeDate === "string" && isIsoDate(input.exchangeDate)) next.exchangeDate = input.exchangeDate;
    else throw new AppError("bad_date", 400);
  }
  if (input.note !== undefined) next.note = cleanText(input.note, LIMITS.note, "note_too_long");
  if (input.password !== undefined) next.password = cleanPassword(input.password);

  // Turning "I'm playing too" on or off adds or removes the host's own seat.
  let addHost: { name: string; key: string; avatar: string } | null = null;
  let removeHost = false;
  if (typeof input.hostPlays === "boolean" && input.hostPlays !== room.settings.hostPlays) {
    lobbyOnly(room);
    next.hostPlays = input.hostPlays;
    if (input.hostPlays) addHost = { ...cleanName(input.hostName), avatar: avatarOrThrow(input.hostAvatar) };
    else removeHost = true;
  }

  if (addHost) {
    const players = await playersOf(room.id);
    if (!players.some((p) => p.is_host)) {
      if (players.length >= MAX_PLAYERS) throw new AppError("room_full", 409);
      const token = newToken();
      const { error } = await db()
        .from("players")
        .insert({
          room_id: room.id,
          name: addHost.name,
          name_key: addHost.key,
          avatar: addHost.avatar,
          token_hash: hashToken(token),
          token_enc: sealToRoom(room.host_pub, token),
          is_host: true,
          link_sent: true,
        });
      if (error) {
        if (error.code === "23505") throw new AppError("name_taken", 409);
        throw error;
      }
    }
  }
  if (removeHost) {
    const { error } = await db().from("players").delete().eq("room_id", room.id).eq("is_host", true);
    if (error) throw error;
  }

  const { error } = await db().from("rooms").update({ settings: next }).eq("id", room.id);
  if (error) throw error;
  await pingRoom(room.id);
  return next;
}

/** Host adds someone by name (no phone, remote family). They get an avatar and their own link. */
export async function hostAddPlayer(hostToken: string, input: { name?: unknown }) {
  const room = await roomByHostToken(hostToken);
  lobbyOnly(room);
  const { name, key } = cleanName(input.name);
  const players = await playersOf(room.id);
  if (players.length >= MAX_PLAYERS) throw new AppError("room_full", 409);

  // Least-used avatar in the room, so hand-added people look distinct.
  const used = new Map<string, number>(AVATAR_IDS.map((a) => [a, 0]));
  for (const p of players) used.set(p.avatar, (used.get(p.avatar) ?? 0) + 1);
  const fewest = Math.min(...used.values());
  const pool = AVATAR_IDS.filter((a) => used.get(a) === fewest);
  const avatar = pool[Math.floor(Math.random() * pool.length)];

  const token = newToken();
  const { data, error } = await db()
    .from("players")
    .insert({ room_id: room.id, name, name_key: key, avatar, token_hash: hashToken(token), token_enc: sealToRoom(room.host_pub, token), is_manual: true })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") throw new AppError("name_taken", 409);
    if (error.code === "P0001") throw new AppError("room_closed", 409);
    throw error;
  }
  await pingRoom(room.id);
  return { id: (data as { id: string }).id };
}

/* ---------- can't-draw rules ---------- */

/** Rules are stored one direction per row; a pair in both directions is shown as one "both ways" rule. */
async function rulesOf(roomId: string): Promise<HostRule[]> {
  const { data, error } = await db().from("exclusions").select("giver_id, receiver_id").eq("room_id", roomId);
  if (error) throw error;
  const rows = (data as { giver_id: string; receiver_id: string }[]).map((r) => `${r.giver_id}>${r.receiver_id}`);
  const set = new Set(rows);
  const out: HostRule[] = [];
  const seen = new Set<string>();
  for (const key of rows) {
    if (seen.has(key)) continue;
    const [a, b] = key.split(">");
    const both = set.has(`${b}>${a}`);
    seen.add(key);
    if (both) seen.add(`${b}>${a}`);
    out.push({ a, b, both });
  }
  return out;
}

/**
 * Everyone in a can't draw anyone in b (and the reverse when both). a and b are
 * each one id or a list, so a whole group is ruled out in one go.
 */
export async function hostAddRule(hostToken: string, input: { a?: unknown; b?: unknown; both?: unknown }) {
  const room = await roomByHostToken(hostToken);
  lobbyOnly(room);
  const ids = (v: unknown) => [...new Set(Array.isArray(v) ? v : [v])];
  const as = ids(input.a);
  const bs = ids(input.b);
  const valid = (l: unknown[]) => l.length > 0 && l.length <= MAX_PLAYERS && l.every((x) => typeof x === "string");
  if (!valid(as) || !valid(bs)) throw new AppError("bad_rule", 400);
  const players = new Set((await playersOf(room.id)).map((p) => p.id));
  if ([...as, ...bs].some((x) => !players.has(x as string))) throw new AppError("player_not_found", 404);
  const keys = new Set<string>();
  for (const a of as as string[])
    for (const b of bs as string[]) {
      if (a === b) continue;
      keys.add(`${a}>${b}`);
      if (input.both === true) keys.add(`${b}>${a}`);
    }
  if (!keys.size) throw new AppError("bad_rule", 400);
  const rows = [...keys].map((k) => {
    const [giver_id, receiver_id] = k.split(">");
    return { room_id: room.id, giver_id, receiver_id };
  });
  const { error } = await db().from("exclusions").upsert(rows, { onConflict: "room_id,giver_id,receiver_id", ignoreDuplicates: true });
  if (error) throw error;
  await pingRoom(room.id);
}

/** Removes the rule between a and b in both directions. */
export async function hostRemoveRule(hostToken: string, a: string, b: string) {
  const room = await roomByHostToken(hostToken);
  lobbyOnly(room);
  const { error } = await db().from("exclusions").delete().eq("room_id", room.id).or(`and(giver_id.eq.${a},receiver_id.eq.${b}),and(giver_id.eq.${b},receiver_id.eq.${a})`);
  if (error) throw error;
  await pingRoom(room.id);
}

/* ---------- the draw ---------- */

/**
 * Draw names. The pairs are picked here and stored by perform_draw(), which
 * locks the room, checks nobody joined or left meanwhile, and closes the lobby
 * in one transaction. Nobody, including the host, is ever sent the full list.
 */
export async function hostDraw(hostToken: string) {
  const room = await roomByHostToken(hostToken);
  if (room.game_type !== "santa") throw new AppError("wrong_game", 400);
  if (room.status !== "lobby") throw new AppError("already_drawn", 409);
  const players = await playersOf(room.id);
  const { data, error } = await db().from("exclusions").select("giver_id, receiver_id").eq("room_id", room.id);
  if (error) throw error;
  const rules = (data as { giver_id: string; receiver_id: string }[]).map((r) => ({ a: r.giver_id, b: r.receiver_id, both: false }));

  if (drawIssues(players, rules).length) throw new AppError("draw_blocked", 409);
  const pairs = drawNames(
    players.map((p) => p.id),
    rules,
  );
  if (!pairs) throw new AppError("draw_blocked", 409);

  const givers = [...pairs.keys()];
  const { data: result, error: rpcError } = await db().rpc("perform_draw", { p_room: room.id, p_givers: givers, p_receivers: givers.map((g) => pairs.get(g)!) });
  if (rpcError) throw rpcError;
  if (result === "already_drawn") throw new AppError("already_drawn", 409);
  if (result === "players_changed") throw new AppError("players_changed", 409);
  if (result !== "ok") throw new AppError("server_error", 500);
  await pingRoom(room.id, "drawn");
}

/**
 * Undo the draw: pairs are deleted and the lobby reopens, so the host can add or
 * remove people and draw again. Every match changes on the next draw.
 */
export async function hostResetDraw(hostToken: string) {
  const room = await roomByHostToken(hostToken);
  if (room.game_type !== "santa") throw new AppError("wrong_game", 400);
  if (room.status !== "drawn") throw new AppError("not_drawn", 409);
  const { data: result, error } = await db().rpc("reset_draw", { p_room: room.id });
  if (error) throw error;
  if (result === "not_drawn") throw new AppError("not_drawn", 409);
  if (result !== "ok") throw new AppError("server_error", 500);
  await pingRoom(room.id, "reset");
}

/* ---------- wishlists ---------- */

const isWishlistLocked = (room: RoomRow) => !!room.settings.wishlistDue && Date.parse(room.settings.wishlistDue) < Date.now();

async function wishlistOf(playerId: string): Promise<WishItem[]> {
  const { data, error } = await db().from("wishlist").select("slot, title, url, note").eq("player_id", playerId).order("slot");
  if (error) throw error;
  return (data as (WishItem & { slot: number })[]).map(({ title, url, note }) => ({ title, url, note }));
}

/** Wishlist item counts per player, in one query joined through players. */
async function wishlistCountsForRoom(roomId: string) {
  const counts = new Map<string, number>();
  const { data, error } = await db().from("wishlist").select("player_id, players!inner(room_id)").eq("players.room_id", roomId);
  if (error) throw error;
  for (const r of data as { player_id: string }[]) counts.set(r.player_id, (counts.get(r.player_id) ?? 0) + 1);
  return counts;
}

function cleanWish(input: unknown): WishItem | null {
  if (!input || typeof input !== "object") throw new AppError("bad_wish", 400);
  const w = input as { title?: unknown; url?: unknown; note?: unknown };
  const title = cleanText(w.title, LIMITS.wishTitle, "wish_title_too_long");
  const url = cleanText(w.url, LIMITS.wishUrl, "bad_wish_url");
  const note = cleanText(w.note, LIMITS.wishNote, "wish_note_too_long");
  if (url && !isWishUrl(url)) throw new AppError("bad_wish_url", 400);
  if (!title) {
    if (url || note) throw new AppError("wish_title_required", 400);
    return null; // an empty slot
  }
  return { title, url, note };
}

/** Replace a player's wishlist (up to 3 items, filled slots first). Locked after the due date. */
export async function saveWishlist(token: string, input: { items?: unknown }) {
  const { player, room } = await playerByToken(token);
  if (isWishlistLocked(room)) throw new AppError("wishlist_locked", 409);
  if (!Array.isArray(input.items) || input.items.length > LIMITS.wishes) throw new AppError("bad_wish", 400);
  const items = input.items.map(cleanWish).filter((w): w is WishItem => w !== null);

  const rows = items.map((w, i) => ({ player_id: player.id, slot: i + 1, title: w.title, url: w.url, note: w.note, updated_at: new Date().toISOString() }));
  if (rows.length) {
    const { error } = await db().from("wishlist").upsert(rows, { onConflict: "player_id,slot" });
    if (error) throw error;
  }
  const { error } = await db().from("wishlist").delete().eq("player_id", player.id).gt("slot", rows.length);
  if (error) throw error;
  await pingRoom(room.id, "wishlist");
  return items;
}

/* ---------- copy settings to a new room ---------- */

/** For latecomers after the draw: a fresh room with the same settings and host seat (no players or rules). */
export async function copyRoom(hostToken: string) {
  const room = await roomByHostToken(hostToken);
  const host = (await playersOf(room.id)).find((p) => p.is_host);
  const { eventName, hostPlays: _hp, ...rest } = room.settings;
  void _hp;
  return createRoom({ game: room.game_type, eventName, hostPlays: !!host, hostName: host?.name, hostAvatar: host?.avatar }, rest);
}

/* ---------- quick tools: coin, dice, picker, wheel ---------- */

const serverRand = cryptoRand((a) => crypto.getRandomValues(a));

/**
 * Flip, roll, pick or spin. The server makes the random choice and stores it as
 * the room's latest play; every screen animates it when the ping arrives.
 */
async function playInRoom(room: RoomRow, by: string, raw: unknown): Promise<ToolPlay> {
  if (!(TOOL_IDS as readonly string[]).includes(room.game_type)) throw new AppError("wrong_game", 400);
  let input;
  try {
    input = cleanInput(raw);
  } catch (e) {
    if (e instanceof ToolError) throw new AppError(e.message, 400);
    throw e;
  }
  if (input.tool !== room.game_type) throw new AppError("wrong_game", 400);
  if (!(await rateLimit(`play:${room.id}`, 40, 60))) throw new AppError("rate_limited", 429);
  const next: ToolPlay = { result: playTool(input, serverRand), by, at: new Date().toISOString(), seq: (room.settings.play?.seq ?? 0) + 1 };
  const { error } = await db().from("rooms").update({ settings: { ...room.settings, play: next } }).eq("id", room.id);
  if (error) throw error;
  await pingRoom(room.id, "played");
  return next;
}

export async function hostPlay(hostToken: string, raw: unknown) {
  const room = await roomByHostToken(hostToken);
  return playInRoom(room, "host", raw);
}

export async function playerPlay(token: string, raw: unknown) {
  const { player, room } = await playerByToken(token);
  return playInRoom(room, player.id, raw);
}
