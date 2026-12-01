"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { play } from "@/lib/client/sound";

const BURST = ["#ffd43b", "#ff5d8f", "#4cc3ff", "#3ddc97", "#ff962e", "#a98bff"];

/** Little sparkle pop around a freshly picked avatar. */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {BURST.map((c, i) => {
        const a = (i / BURST.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <motion.svg
            key={i}
            viewBox="0 0 10 10"
            className="absolute top-1/2 left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2"
            initial={{ x: Math.cos(a) * 22, y: Math.sin(a) * 22, scale: 0, rotate: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * 52, y: Math.sin(a) * 52, scale: [0, 1.3, 0], rotate: 120, opacity: [1, 1, 0] }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          >
            <path d="M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z" fill={c} />
          </motion.svg>
        );
      })}
    </span>
  );
}

/** `compact` packs all 24 into four rows of six, so a picker fits on one phone screen. */
export function AvatarPicker({ value, onChange, size = 76, compact = false }: { value: string | null; onChange: (id: string) => void; size?: number; compact?: boolean }) {
  const t = useTranslations("avatars");
  // Bumped on every pick so the same avatar can celebrate again.
  const [pick, setPick] = useState(0);
  const [happy, setHappy] = useState(false);

  useEffect(() => {
    if (!pick) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHappy(true);
    const t1 = setTimeout(() => setHappy(false), 900);
    return () => clearTimeout(t1);
  }, [pick]);

  return (
    <div className={`grid ${compact ? "grid-cols-6 gap-1.5 sm:gap-2.5" : "grid-cols-4 gap-2.5 sm:grid-cols-6"}`} role="radiogroup">
      {AVATAR_IDS.map((id) => {
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            onClick={() => {
              play("pick");
              setPick((n) => n + 1);
              onChange(id);
            }}
            aria-label={t(id)}
            aria-checked={selected}
            className="group relative rounded-[18px] transition-transform active:scale-95"
          >
            <motion.span
              key={selected ? `on-${pick}` : "off"}
              className="block origin-bottom"
              initial={false}
              animate={
                selected && pick
                  ? { y: [0, 3, -16, 0, -4, -4], scaleX: [1, 1.12, 0.92, 1.06, 1, 1], scaleY: [1, 0.86, 1.1, 0.95, 1, 1], rotate: [0, 0, -6, 4, 0, 0] }
                  : { y: selected ? -4 : 0 }
              }
              transition={selected && pick ? { duration: 0.7, times: [0, 0.15, 0.4, 0.62, 0.82, 1], ease: "easeOut" } : { type: "spring", stiffness: 400, damping: 20 }}
            >
              <Avatar
                id={id}
                size={size}
                bob={selected}
                happy={selected && happy}
                className={`aspect-square !h-auto !w-full transition-shadow ${selected ? "shadow-pop" : "group-hover:shadow-pop-sm"}`}
              />
            </motion.span>
            {selected && pick > 0 && <Burst key={pick} />}
            {selected && (
              <motion.span
                key={`check-${pick}`}
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 14, delay: 0.15 }}
                className="absolute -top-1.5 -right-1.5 z-20 flex size-6 items-center justify-center rounded-full border-2 border-edge bg-orange text-white"
              >
                <Check className="size-3.5" strokeWidth={4} />
              </motion.span>
            )}
          </button>
        );
      })}
    </div>
  );
}
