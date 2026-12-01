import { Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { AVATARS, shade, type Paint } from "@/components/avatar-art";
import { LOOKS, recolor, type LookId } from "@/components/avatar-looks";

/**
 * Turns a drawn avatar into a standalone SVG file. Pages show these as plain
 * <img>s, so a list of avatars costs the browser a few images instead of
 * thousands of live SVG nodes with gradients and an outline filter.
 *
 * Variants: "open" (resting face), "blink" (eyes shut, flashed over "open"),
 * "happy" (^^ eyes, right after being picked).
 */

export const AVATAR_VARIANTS = ["open", "blink", "happy"] as const;
export type AvatarVariant = (typeof AVATAR_VARIANTS)[number];

/** Bump when the art changes, so browsers drop their year-long cached copies. */
export const AVATAR_ART_VERSION = 1;

export const avatarSrc = (id: string, look: LookId, variant: AvatarVariant = "open") =>
  `/av/v${AVATAR_ART_VERSION}/${look}/${AVATARS[id] ? id : "bear"}-${variant}.svg`;

/* ---------- a tiny React-element → SVG string serializer ---------- */

// React prop names that aren't the SVG attribute name with dashes.
const RENAME: Record<string, string> = { className: "class", viewBox: "viewBox", in2: "in2" };
const attrName = (k: string) => RENAME[k] ?? k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function toSvg(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(toSvg).join("");
  if (!isValidElement(node)) return "";
  const el = node as ReactElement<Record<string, unknown>>;
  // The art's face parts are plain function components: expand them in place.
  if (typeof el.type === "function") return toSvg((el.type as (p: unknown) => ReactNode)(el.props));
  const kids = toSvg(el.props.children as ReactNode);
  if ((el.type as unknown) === Fragment) return kids;
  const attrs = Object.entries(el.props)
    .filter(([k, v]) => k !== "children" && v !== undefined && v !== null && v !== false && typeof v !== "function" && typeof v !== "object")
    .map(([k, v]) => ` ${attrName(k)}="${esc(String(v))}"`)
    .join("");
  return `<${String(el.type)}${attrs}>${kids}</${String(el.type)}>`;
}

/* ---------- the file ---------- */

const VARIANT_CSS: Record<AvatarVariant, string> = {
  open: ".pr-eye-happy{display:none}",
  blink: ".pr-eye-happy{display:none}.pr-eye{transform-box:fill-box;transform-origin:center;transform:scaleY(.1)}",
  happy: ".pr-look{display:none}",
};

export function avatarSvg(id: string, lookId: LookId, variant: AvatarVariant): string {
  const ch = AVATARS[id] ?? AVATARS.bear;
  const lk = LOOKS[lookId];
  const used = new Map<string, string>();
  const paint: Paint = {
    fill: (raw) => {
      const hex = lk.color(raw);
      const gid = `g${hex.slice(1)}`;
      used.set(hex, gid);
      return `url(#${gid})`;
    },
  };
  const drawn = ch.draw(paint);
  const art = toSvg(lookId === "classic" ? drawn : recolor(drawn, lk.color));

  const gradients = [...used]
    .map(
      ([hex, gid]) =>
        `<radialGradient id="${gid}" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="${shade(hex, lk.hi)}"/><stop offset="0.55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex, lk.lo)}"/></radialGradient>`,
    )
    .join("");
  const outline = lk.outline
    ? `<filter id="o" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="grown"/><feFlood flood-color="#1d1714"/><feComposite in2="grown" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    : "";
  const gloss = lk.gloss ? `<ellipse cx="37" cy="33" rx="8" ry="4.2" fill="#fff" opacity="0.55" transform="rotate(-32 37 33)"/>` : "";

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<defs>${gradients}${outline}</defs><style>${VARIANT_CSS[variant]}</style>` +
    `<g${lk.outline ? ` filter="url(#o)"` : ""}>${art}</g>${gloss}</svg>`
  );
}
