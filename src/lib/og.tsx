import { Children, createElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { AVATARS, shade, type Paint } from "@/components/avatar-art";

/** Satori only draws plain SVG tags, so expand the avatar's small helper components first. */
function intrinsic(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(intrinsic);
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<{ children?: ReactNode; className?: string }>;
  if (typeof el.type === "function") return intrinsic((el.type as (p: object) => ReactNode)(el.props));
  const { children, className: _cls, ...rest } = el.props;
  void _cls;
  const kids = Children.toArray(children).map(intrinsic);
  if ((el.type as unknown) === Fragment) return kids;
  return createElement(el.type as string, { ...rest, key: el.key ?? undefined }, ...kids);
}

export const OG = { ink: "#231b16", cream: "#fff7ec", orange: "#ff962e", soft: "#6b5d53", sun: "#ffd43b" };

/** An avatar tile for next/og images (Satori), with its gradients inlined. */
export function OgAvatar({ id, size, rotate = 0, shadow = true, frame = true }: { id: string; size: number; rotate?: number; shadow?: boolean; frame?: boolean }) {
  const ch = AVATARS[id] ?? AVATARS.bear;
  const used = new Map<string, string>();
  const paint: Paint = {
    fill: (hex) => {
      const gid = `g${id}${hex.slice(1)}`;
      used.set(hex, gid);
      return `url(#${gid})`;
    },
  };
  const art = intrinsic(ch.draw(paint));
  const border = frame ? Math.max(3, Math.round(size / 24)) : 0;
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: frame ? size * 0.26 : 0,
        background: ch.tile,
        border: frame ? `${border}px solid ${OG.ink}` : "none",
        overflow: "hidden",
        transform: `rotate(${rotate}deg)`,
        boxShadow: shadow && frame ? `${border * 1.5}px ${border * 1.5}px 0 ${OG.ink}` : "none",
      }}
    >
      <svg viewBox="0 0 100 100" width={size - border * 2} height={size - border * 2}>
        <defs>
          {[...used].map(([hex, gid]) => (
            <radialGradient key={gid} id={gid} cx="36%" cy="30%" r="78%">
              <stop offset="0" stopColor={shade(hex, 0.45)} />
              <stop offset="0.55" stopColor={hex} />
              <stop offset="1" stopColor={shade(hex, -0.2)} />
            </radialGradient>
          ))}
        </defs>
        {art}
      </svg>
    </div>
  );
}

/** Fetch a Google font subset as TTF for Satori. Returns null offline so images still render. */
export async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}
