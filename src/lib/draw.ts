/**
 * Secret Santa draw. Pure functions, so the same code can run in a server
 * route later. Prefers one big circle; falls back to any valid assignment.
 */

import { LIMITS } from "@/lib/santa";

export type Rule = { a: string; b: string; both: boolean };

function allowedMap(ids: string[], rules: Rule[]) {
  const banned = new Set<string>();
  for (const r of rules) {
    banned.add(`${r.a}>${r.b}`);
    if (r.both) banned.add(`${r.b}>${r.a}`);
  }
  const allowed = new Map<string, string[]>();
  for (const g of ids)
    allowed.set(
      g,
      ids.filter((r) => r !== g && !banned.has(`${g}>${r}`)),
    );
  return allowed;
}

/** Unbiased random integer in [0, n) from the platform's crypto RNG. */
function randomInt(n: number) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  do globalThis.crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

function shuffle<T>(a: T[]) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Bipartite matching (Kuhn). Returns giver -> receiver, or null. */
function anyAssignment(ids: string[], allowed: Map<string, string[]>) {
  const owner = new Map<string, string>(); // receiver -> giver
  const tryAssign = (g: string, seen: Set<string>): boolean => {
    for (const r of shuffle(allowed.get(g)!)) {
      if (seen.has(r)) continue;
      seen.add(r);
      const cur = owner.get(r);
      if (!cur || tryAssign(cur, seen)) {
        owner.set(r, g);
        return true;
      }
    }
    return false;
  };
  for (const g of shuffle(ids)) if (!tryAssign(g, new Set())) return null;
  const result = new Map<string, string>();
  for (const [r, g] of owner) result.set(g, r);
  return result;
}

/** Randomised backtracking for a single Hamiltonian cycle, with a step budget. */
function oneCircle(ids: string[], allowed: Map<string, string[]>, budget = 20_000) {
  const start = ids[randomInt(ids.length)];
  const path = [start];
  const used = new Set(path);
  let steps = 0;
  const go = (): boolean => {
    if (++steps > budget) return false;
    const cur = path[path.length - 1];
    if (path.length === ids.length) return allowed.get(cur)!.includes(start);
    for (const nxt of shuffle(allowed.get(cur)!)) {
      if (used.has(nxt)) continue;
      path.push(nxt);
      used.add(nxt);
      if (go()) return true;
      path.pop();
      used.delete(nxt);
    }
    return false;
  };
  if (!go()) return null;
  const result = new Map<string, string>();
  path.forEach((g, i) => result.set(g, path[(i + 1) % path.length]));
  return result;
}

export function drawNames(ids: string[], rules: Rule[]) {
  if (ids.length < LIMITS.minPlayers) return null;
  const allowed = allowedMap(ids, rules);
  return oneCircle(ids, allowed) ?? anyAssignment(ids, allowed);
}

export type DrawIssue = { code: "too_few"; count: number } | { code: "cant_give" | "cant_receive"; name: string } | { code: "no_pairing" };

/** Reasons the draw can't happen, as codes for translated messages. Empty array = OK to draw. */
export function drawIssues(players: { id: string; name: string }[], rules: Rule[]): DrawIssue[] {
  const ids = players.map((p) => p.id);
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";
  if (ids.length < LIMITS.minPlayers) return [{ code: "too_few", count: ids.length }];
  const allowed = allowedMap(ids, rules);
  const issues: DrawIssue[] = [];
  for (const g of ids) if (allowed.get(g)!.length === 0) issues.push({ code: "cant_give", name: name(g) });
  for (const r of ids) if (!ids.some((g) => allowed.get(g)!.includes(r))) issues.push({ code: "cant_receive", name: name(r) });
  if (issues.length === 0 && !anyAssignment(ids, allowed)) issues.push({ code: "no_pairing" });
  return issues;
}

/** English reasons, used by the design mockups. */
export function drawProblems(players: { id: string; name: string }[], rules: Rule[]) {
  return drawIssues(players, rules).map((i) =>
    i.code === "too_few"
      ? `You need at least ${LIMITS.minPlayers} players to draw. You have ${i.count}.`
      : i.code === "cant_give"
        ? `Too many rules on ${i.name}: they can't give to anyone.`
        : i.code === "cant_receive"
          ? `Too many rules on ${i.name}: nobody can give to them.`
          : "These rules leave no way to pair everyone. Try removing a rule.",
  );
}
