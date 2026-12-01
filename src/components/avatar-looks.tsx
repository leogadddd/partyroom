import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Avatar "looks": a colour and finish pass laid over the hand-drawn pack.
 * Each look recolours every hex fill/stroke in a character, swaps the tile
 * background, and can add a sticker outline, a gloss highlight or tile rays.
 */

export type LookId = "classic" | "juicy" | "sticker" | "candy" | "pop";

export type Look = {
  id: LookId;
  name: string;
  blurb: string;
  /** Recolour one hex colour from the art. */
  color: (hex: string) => string;
  /** CSS background for the tile, from the character's original tile colour. */
  tile: (hex: string) => string;
  /** Gradient stops for shaded shapes: highlight and shadow amounts. */
  hi: number;
  lo: number;
  outline?: boolean;
  gloss?: boolean;
};

/* ---------- colour maths ---------- */

type HSL = [number, number, number];

function toHsl(hex: string): HSL {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function toHex([h, s, l]: HSL) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
const hueOf = (hex: string) => toHsl(hex)[0];

/** Push saturation up; leave inks, near-whites and true greys mostly alone. */
function vivid(k: number, add: number, lift = 0) {
  return (hex: string) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
    const [h, s, l] = toHsl(hex);
    if (l < 0.24 || l > 0.95) return hex;
    const s2 = s < 0.06 ? s + add * 0.4 : clamp(s * k + add);
    return toHex([h, s2, clamp(l + lift, 0.2, 0.9)]);
  };
}

/* ---------- the looks ---------- */

export const LOOKS: Record<LookId, Look> = {
  classic: {
    id: "classic",
    name: "Classic",
    blurb: "What ships today: soft pastels.",
    color: (h) => h,
    tile: (h) => h,
    hi: 0.45,
    lo: -0.2,
  },
  juicy: {
    id: "juicy",
    name: "Juicy",
    blurb: "Same drawings, richer colour and deeper shading. Safest upgrade.",
    color: vivid(1.45, 0.1, 0.01),
    tile: (h) => hsl(hueOf(h), 0.92, 0.74),
    hi: 0.55,
    lo: -0.3,
  },
  sticker: {
    id: "sticker",
    name: "Sticker",
    blurb: "Juicy colour plus a thick ink outline, to match the app's bordered cards.",
    color: vivid(1.5, 0.12),
    tile: (h) => hsl(hueOf(h), 0.88, 0.7),
    hi: 0.5,
    lo: -0.25,
    outline: true,
  },
  candy: {
    id: "candy",
    name: "Candy",
    blurb: "Glossy highlight and a two-tone gradient tile. Most toy-like.",
    color: vivid(1.55, 0.12, 0.02),
    tile: (h) => {
      const x = hueOf(h);
      return `linear-gradient(150deg, ${hsl(x, 1, 0.82)} 0%, ${hsl(x + 28, 0.9, 0.62)} 100%)`;
    },
    hi: 0.6,
    lo: -0.32,
    gloss: true,
  },
  pop: {
    id: "pop",
    name: "Pop",
    blurb: "Loudest: maxed colour on a sunburst tile. Best for party energy, busiest in a crowd.",
    color: vivid(1.8, 0.18, 0.02),
    tile: (h) => {
      const x = hueOf(h);
      return `repeating-conic-gradient(from 0deg at 50% 62%, ${hsl(x, 1, 0.64)} 0deg 15deg, ${hsl(x, 1, 0.57)} 15deg 30deg)`;
    },
    hi: 0.55,
    lo: -0.35,
    outline: true,
  },
};

export const LOOK_IDS = Object.keys(LOOKS) as LookId[];

/* ---------- recolouring a drawn character ---------- */

const COLOR_PROPS = ["fill", "stroke", "stopColor"] as const;

/**
 * Walk the drawn element tree and recolour every hex colour. The pack's face
 * parts are plain function components with no hooks, so they are expanded
 * in place to reach the shapes inside.
 */
export function recolor(node: ReactNode, f: (hex: string) => string): ReactNode {
  if (Array.isArray(node)) return node.map((n) => recolor(n, f));
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<Record<string, unknown>>;
  if (typeof el.type === "function") return recolor((el.type as (p: unknown) => ReactNode)(el.props), f);
  const next: Record<string, unknown> = {};
  for (const k of COLOR_PROPS) {
    const v = el.props[k];
    if (typeof v === "string" && v.startsWith("#")) next[k] = f(v);
  }
  const kids = el.props.children as ReactNode;
  if (kids === undefined) return cloneElement(el, next);
  const mapped = recolor(kids, f);
  return Array.isArray(mapped) ? cloneElement(el, next, ...mapped) : cloneElement(el, next, mapped);
}
