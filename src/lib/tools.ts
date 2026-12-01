/**
 * The quick party tools: coin toss, dice, random picker, spin the wheel.
 *
 * Pure rules shared by the solo pages (random in the browser) and rooms (random
 * on the server, so nobody can fake a result). Each play is validated here.
 */

export const TOOL_IDS = ["coin", "dice", "picker", "wheel"] as const;
export type ToolId = (typeof TOOL_IDS)[number];
export const isToolId = (v: unknown): v is ToolId => typeof v === "string" && (TOOL_IDS as readonly string[]).includes(v);

export const DIE_SIDES = [4, 6, 8, 10, 12, 20] as const;
export const LIMITS = { dice: 6, entries: 50, entryLen: 24, slices: 20, teams: 8 } as const;

export type ToolInput =
  | { tool: "coin" }
  | { tool: "dice"; sides: number; count: number }
  | { tool: "picker"; names: string[]; mode: "pick" | "teams"; count: number }
  | { tool: "wheel"; slices: string[] };

export type ToolResult =
  | { tool: "coin"; side: "heads" | "tails" }
  | { tool: "dice"; sides: number; rolls: number[] }
  | { tool: "picker"; mode: "pick"; picked: string[]; pool: string[] }
  | { tool: "picker"; mode: "teams"; teams: string[][] }
  | { tool: "wheel"; slices: string[]; index: number };

/** The latest play in a room: who did it, and a sequence number so every screen animates exactly once. */
export type ToolPlay = { result: ToolResult; by: string; at: string; seq: number };

export class ToolError extends Error {}

/** Unbiased random integer in [0, n), from whatever crypto the caller has. */
export type Rand = (n: number) => number;

export function cryptoRand(getRandomValues: (a: Uint32Array) => Uint32Array): Rand {
  return (n) => {
    // Rejection sampling, so no slice of the range is more likely than another.
    const limit = Math.floor(0x1_0000_0000 / n) * n;
    const buf = new Uint32Array(1);
    let x: number;
    do x = getRandomValues(buf)[0];
    while (x >= limit);
    return x % n;
  };
}

function shuffle<T>(items: T[], rand: Rand) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function cleanList(input: unknown, max: number) {
  if (!Array.isArray(input)) throw new ToolError("bad_list");
  const out = input
    .map((s) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim() : ""))
    .filter(Boolean)
    .map((s) => [...s].slice(0, LIMITS.entryLen).join(""));
  if (out.length > max) throw new ToolError("too_many");
  return out;
}

/** Check and normalise a play request. Throws ToolError with an error code. */
export function cleanInput(raw: unknown): ToolInput {
  const r = (raw ?? {}) as Record<string, unknown>;
  switch (r.tool) {
    case "coin":
      return { tool: "coin" };
    case "dice": {
      const sides = Number(r.sides);
      const count = Number(r.count);
      if (!(DIE_SIDES as readonly number[]).includes(sides)) throw new ToolError("bad_dice");
      if (!Number.isInteger(count) || count < 1 || count > LIMITS.dice) throw new ToolError("bad_dice");
      return { tool: "dice", sides, count };
    }
    case "picker": {
      const names = cleanList(r.names, LIMITS.entries);
      const mode = r.mode === "teams" ? "teams" : "pick";
      const count = Number(r.count);
      if (names.length < 2) throw new ToolError("need_two");
      const max = mode === "teams" ? Math.min(LIMITS.teams, names.length) : names.length;
      if (!Number.isInteger(count) || count < (mode === "teams" ? 2 : 1) || count > max) throw new ToolError("bad_count");
      return { tool: "picker", names, mode, count };
    }
    case "wheel": {
      const slices = cleanList(r.slices, LIMITS.slices);
      if (slices.length < 2) throw new ToolError("need_two");
      return { tool: "wheel", slices };
    }
    default:
      throw new ToolError("bad_tool");
  }
}

export function play(input: ToolInput, rand: Rand): ToolResult {
  switch (input.tool) {
    case "coin":
      return { tool: "coin", side: rand(2) === 0 ? "heads" : "tails" };
    case "dice":
      return { tool: "dice", sides: input.sides, rolls: Array.from({ length: input.count }, () => rand(input.sides) + 1) };
    case "picker": {
      const order = shuffle(input.names, rand);
      if (input.mode === "pick") return { tool: "picker", mode: "pick", picked: order.slice(0, input.count), pool: input.names };
      const teams: string[][] = Array.from({ length: input.count }, () => []);
      order.forEach((n, i) => teams[i % input.count].push(n));
      return { tool: "picker", mode: "teams", teams };
    }
    case "wheel":
      return { tool: "wheel", slices: input.slices, index: rand(input.slices.length) };
  }
}

/** Defaults for a fresh tool, given who's around (room players, or none when solo). */
export function defaultInput(tool: ToolId, names: string[] = []): ToolInput {
  switch (tool) {
    case "coin":
      return { tool: "coin" };
    case "dice":
      return { tool: "dice", sides: 6, count: 2 };
    case "picker":
      return { tool: "picker", names: names.length >= 2 ? names : ["Alex", "Sam", "Jo", "Kim"], mode: "pick", count: 1 };
    case "wheel":
      return { tool: "wheel", slices: names.length >= 2 ? names.slice(0, LIMITS.slices) : ["Pizza", "Tacos", "Sushi", "Burgers", "Noodles", "Salad"] };
  }
}
