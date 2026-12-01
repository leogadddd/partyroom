"use client";

import { useId } from "react";
import { AVATARS } from "@/components/avatar-art";
import { LOOKS, type LookId } from "@/components/avatar-looks";
import { AVATAR_IDS } from "@/lib/avatar-ids";
import { avatarSrc } from "@/lib/avatar-svg";

export { AVATARS };
export { AVATAR_IDS };

/**
 * An avatar on its tile. The character itself is a prebuilt SVG file shown as
 * an <img> (see /av/... and lib/avatar-svg), so lists of avatars stay cheap.
 * "Alive" motion is done on the image layers with CSS transforms and opacity,
 * which the browser animates off the main thread:
 * breathe = gentle scale, bob = bounce, blink = an eyes-shut copy flashed on top.
 */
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
  /** Breathe and blink now and then. */
  alive?: boolean;
  /** Gently bounce in place. */
  bob?: boolean;
  /** Colour and finish pass; see avatar-looks. */
  look?: LookId;
  /** Squinty ^^ eyes, e.g. right after being picked. */
  happy?: boolean;
}) {
  const rawId = useId();
  // Stable per-instance timing so a crowd of avatars doesn't blink in unison.
  const seed = [...(rawId + id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ch = AVATARS[id] ?? AVATARS.bear;
  const radius = Math.max(10, size * 0.26);

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden ${tile ? "border-edge" : ""} ${className}`}
      style={{
        ["--blink" as string]: `${4 + (seed % 5)}s`,
        ["--blink-delay" as string]: `-${(seed % 37) / 10}s`,
        ["--bob-delay" as string]: `-${(seed % 23) / 10}s`,
        ["--breathe" as string]: `${3 + (seed % 7) / 5}s`,
        width: size,
        height: size,
        borderRadius: radius,
        background: tile ? LOOKS[look].tile(ch.tile) : "transparent",
        borderWidth: tile ? (size >= 64 ? 3 : 2) : 0,
        boxShadow: ring ? "0 0 0 3px var(--color-white), 0 0 0 6px var(--color-edge)" : undefined,
      }}
      role="img"
      aria-label={ch.name}
    >
      <span className={`absolute inset-0 ${bob ? "pr-bob" : ""}`}>
        <span className={`absolute inset-0 ${alive ? "pr-breathe" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny prebuilt SVGs; next/image adds nothing here */}
          <img src={avatarSrc(id, look, happy ? "happy" : "open")} alt="" draggable={false} decoding="async" className="absolute inset-0 size-full select-none" />
          {alive && !happy && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarSrc(id, look, "blink")} alt="" draggable={false} decoding="async" className="pr-blink absolute inset-0 size-full select-none" />
          )}
        </span>
      </span>
    </span>
  );
}
