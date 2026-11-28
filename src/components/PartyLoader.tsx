"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Doodle } from "@/components/ui";

const CREW = ["fox", "panda", "bunny", "penguin"];
const LINES = 4;

/** Full-height loading scene: a little crew hopping in a wave, with rotating captions. */
export function PartyLoader({ label }: { label?: string }) {
  const t = useTranslations("common");
  const [line, setLine] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setLine((l) => (l + 1) % LINES), 1600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-24" role="status" aria-live="polite">
      <div className="relative">
        <Doodle kind="sparkle" color="#ffd43b" className="pr-float absolute -top-8 -left-6 size-8" />
        <Doodle kind="star" color="#4169f0" className="pr-float absolute -top-10 right-0 size-7" />
        <div className="flex items-end gap-3">
          {CREW.map((id, i) => (
            <div key={id} className="flex flex-col items-center">
              <motion.div
                animate={{ y: [0, -26, 0], rotate: [0, i % 2 ? 8 : -8, 0], scaleY: [1, 1.04, 0.94, 1] }}
                transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.14, ease: "easeInOut", repeatDelay: 0.35 }}
              >
                <Avatar id={id} size={56} />
              </motion.div>
              <motion.span
                className="mt-1.5 block h-2 w-10 rounded-full bg-ink/15"
                animate={{ scaleX: [1, 0.6, 1], opacity: [1, 0.5, 1] }}
                transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.14, ease: "easeInOut", repeatDelay: 0.35 }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 h-8 overflow-hidden text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={label ?? line}
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -18, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="font-display text-xl font-semibold"
          >
            {label ?? t(`loadingLines.${line}`)}
          </motion.p>
        </AnimatePresence>
      </div>
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}

/** Small inline spinner for busy buttons. */
export function Spinner({ className = "size-5" }: { className?: string }) {
  return <span className={`inline-block animate-spin rounded-full border-[3px] border-current border-t-transparent ${className}`} aria-hidden />;
}
