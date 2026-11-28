"use client";

import { useId } from "react";
import { AVATARS, shade, type Paint } from "@/components/avatar-art";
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
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  // Stable per-instance timing so a crowd of avatars doesn't blink in unison.
  const seed = [...(rawId + id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ch = AVATARS[id] ?? AVATARS.bear;
  const used = new Map<string, string>();
  const paint: Paint = {
    fill: (hex) => {
      const gid = `g${uid}${hex.slice(1)}`;
      used.set(hex, gid);
      return `url(#${gid})`;
    },
  };
  const art = ch.draw(paint);
  const radius = Math.max(10, size * 0.26);

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden ${tile ? "border-ink" : ""} ${alive ? "pr-alive" : ""} ${className}`}
      style={{
        ["--blink" as string]: `${4 + (seed % 5)}s`,
        ["--blink-delay" as string]: `-${(seed % 37) / 10}s`,
        ["--bob-delay" as string]: `-${(seed % 23) / 10}s`,
        width: size,
        height: size,
        borderRadius: radius,
        background: tile ? ch.tile : "transparent",
        borderWidth: tile ? (size >= 64 ? 3 : 2) : 0,
        boxShadow: ring ? "0 0 0 3px var(--color-white), 0 0 0 6px var(--color-ink)" : undefined,
      }}
      role="img"
      aria-label={ch.name}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden className={bob ? "pr-bob" : undefined}>
        <defs>
          {[...used].map(([hex, gid]) => (
            <radialGradient key={gid} id={gid} cx="36%" cy="30%" r="78%">
              <stop offset="0" stopColor={shade(hex, 0.45)} />
              <stop offset="0.55" stopColor={hex} />
              <stop offset="1" stopColor={shade(hex, -0.2)} />
            </radialGradient>
          ))}
        </defs>
        {tile && <ellipse cx={50} cy={96} rx={34} ry={6} fill="#000" opacity={0.06} />}
        {art}
      </svg>
    </span>
  );
}
