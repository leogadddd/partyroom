"use client";

import { useId } from "react";
import { AVATARS, shade, type Paint } from "@/components/avatar-art";
import { LOOKS, recolor, type LookId } from "@/components/avatar-looks";
import { AVATAR_IDS } from "@/lib/avatar-ids";

export { AVATARS };
export { AVATAR_IDS };

export function Avatar({
  id,
  size = 64,
  tile = true,
  className = "",
  ring = false,
  alive = true,
  bob = false,
  look = "pop",
  happy = false,
}: {
  id: string;
  size?: number;
  tile?: boolean;
  className?: string;
  ring?: boolean;
  /** Blink now and then. */
  alive?: boolean;
  /** Gently bounce in place. */
  bob?: boolean;
  /** Colour and finish pass; see avatar-looks. */
  look?: LookId;
  /** Squinty ^^ eyes, e.g. right after being picked. */
  happy?: boolean;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  // Stable per-instance timing so a crowd of avatars doesn't blink in unison.
  const seed = [...(rawId + id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ch = AVATARS[id] ?? AVATARS.bear;
  const lk = LOOKS[look];
  const used = new Map<string, string>();
  const paint: Paint = {
    fill: (raw) => {
      const hex = lk.color(raw);
      const gid = `g${uid}${hex.slice(1)}`;
      used.set(hex, gid);
      return `url(#${gid})`;
    },
  };
  const drawn = ch.draw(paint);
  const art = look === "classic" ? drawn : recolor(drawn, lk.color);
  const outlineId = `o${uid}`;
  const radius = Math.max(10, size * 0.26);

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden ${tile ? "border-edge" : ""} ${alive ? "pr-alive" : ""} ${happy ? "pr-happy" : ""} ${className}`}
      style={{
        ["--blink" as string]: `${4 + (seed % 5)}s`,
        ["--blink-delay" as string]: `-${(seed % 37) / 10}s`,
        ["--bob-delay" as string]: `-${(seed % 23) / 10}s`,
        ["--breathe" as string]: `${3 + (seed % 7) / 5}s`,
        ["--look" as string]: `${7 + (seed % 9)}s`,
        ["--look-delay" as string]: `-${(seed % 53) / 10}s`,
        width: size,
        height: size,
        borderRadius: radius,
        background: tile ? lk.tile(ch.tile) : "transparent",
        borderWidth: tile ? (size >= 64 ? 3 : 2) : 0,
        boxShadow: ring ? "0 0 0 3px var(--color-white), 0 0 0 6px var(--color-edge)" : undefined,
      }}
      role="img"
      aria-label={ch.name}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden className={bob ? "pr-bob" : undefined}>
        <defs>
          {[...used].map(([hex, gid]) => (
            <radialGradient key={gid} id={gid} cx="36%" cy="30%" r="78%">
              <stop offset="0" stopColor={shade(hex, lk.hi)} />
              <stop offset="0.55" stopColor={hex} />
              <stop offset="1" stopColor={shade(hex, lk.lo)} />
            </radialGradient>
          ))}
          {lk.outline && (
            <filter id={outlineId} x="-20%" y="-20%" width="140%" height="140%">
              <feMorphology in="SourceAlpha" operator="dilate" radius={2.4} result="grown" />
              <feFlood floodColor="#1d1714" />
              <feComposite in2="grown" operator="in" result="edge" />
              <feMerge>
                <feMergeNode in="edge" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          )}
        </defs>
        {tile && <ellipse cx={50} cy={96} rx={34} ry={6} fill="#000" opacity={lk.outline ? 0.12 : 0.06} />}
        <g className="pr-breathe">
          <g filter={lk.outline ? `url(#${outlineId})` : undefined}>{art}</g>
          {lk.gloss && <ellipse cx={37} cy={33} rx={8} ry={4.2} fill="#fff" opacity={0.55} transform="rotate(-32 37 33)" />}
        </g>
      </svg>
    </span>
  );
}
