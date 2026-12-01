"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { GiftBox } from "@/components/GiftBox";
import { Doodle, Sticker } from "@/components/ui";

const CROWD = [
  { avatar: "fox", name: "Mia" },
  { avatar: "panda", name: "Jun" },
  { avatar: "reindeer", name: "Sam" },
  { avatar: "bunny", name: "Ava" },
  { avatar: "penguin", name: "Leo" },
  { avatar: "frog", name: "Noor" },
  { avatar: "cat", name: "Kai" },
  { avatar: "gingerbread", name: "Gran" },
];

/** Looping demo of a lobby filling up, shown beside the landing hero. */
export function HeroScene() {
  const t = useTranslations("landing");
  const [count, setCount] = useState(2);

  useEffect(() => {
    const id = setInterval(() => setCount((c) => (c >= CROWD.length + 2 ? 0 : c + 1)), 1100);
    return () => clearInterval(id);
  }, []);
  const shown = Math.min(count, CROWD.length);

  return (
    <div className="relative mx-auto w-full max-w-[22rem] pt-6 pb-10 lg:max-w-[26rem]">
      {/* floating friends around the phone */}
      <div className="absolute -top-2 -left-6 z-20 rotate-[-8deg] sm:-left-12">
        <Avatar id="santa" size={78} bob />
      </div>
      <div className="absolute top-24 -right-4 z-20 rotate-[10deg] sm:-right-12">
        <Avatar id="koala" size={64} bob />
      </div>
      <motion.div
        className="absolute -bottom-2 -left-4 z-20 sm:-left-14"
        animate={{ rotate: [0, -8, 8, -4, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, repeatDelay: 1.6 }}
      >
        <GiftBox size={96} />
      </motion.div>
      <Doodle kind="sparkle" color="#ffd43b" className="pr-float absolute top-2 right-6 size-10" />
      <Doodle kind="burst" color="#ff962e" className="pr-float absolute right-0 bottom-16 size-9" />

      {/* the phone */}
      <div className="relative rotate-[2deg] rounded-[40px] border-[4px] border-edge bg-ink p-2 shadow-pop-lg dark:bg-[#0a0a0a]">
        <div className="paper overflow-hidden rounded-[32px] px-4 pt-5 pb-6">
          <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-ink/20" />
          <div className="flex items-center justify-between">
            <span className="chip bg-mint text-xs">
              <span className="size-2 animate-pulse rounded-full bg-leaf" /> {t("demoLive", { count: shown })}
            </span>
            <Sticker tilt={5} className="text-base">
              {t("demoSticker")}
            </Sticker>
          </div>
          <p className="mt-3 font-display text-2xl leading-tight font-bold">{t("demoEvent")}</p>
          <div className="card mt-3 flex items-center gap-3 bg-sky p-3">
            <FakeQr />
            <div>
              <p className="label !mb-0 text-xs">{t("demoCodeLabel")}</p>
              <p className="font-display text-2xl font-bold tracking-wide">SNOW-42</p>
            </div>
          </div>
          <div className="mt-4 grid h-[10.5rem] grid-cols-4 content-start gap-2.5 overflow-hidden">
            <AnimatePresence>
              {CROWD.slice(0, shown).map((p) => (
                <motion.div
                  key={p.name}
                  initial={{ scale: 0.2, opacity: 0, y: 16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 16 }}
                  className="flex flex-col items-center"
                >
                  <Avatar id={p.avatar} size={56} />
                  <p className="mt-0.5 text-[11px] font-bold">{p.name}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {/* Fixed slot so the button appearing never changes the page height. */}
          <div className="mt-2 h-12">
            <AnimatePresence>
              {count > CROWD.length && (
                <motion.div
                  initial={{ y: 20, opacity: 0, rotate: -4 }}
                  animate={{ y: 0, opacity: 1, rotate: -2 }}
                  exit={{ opacity: 0 }}
                  className="btn btn-primary h-12 w-full text-base"
                >
                  {t("demoDraw")}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A QR-looking pattern for the demo phone. Not scannable on purpose. */
function FakeQr() {
  const corner = (x: number, y: number) => (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
  const cells = Array.from({ length: 81 }, (_, i) => {
    const x = i % 9;
    const y = Math.floor(i / 9);
    if (corner(x, y)) return true;
    return (x * 7 + y * 11 + x * y) % 5 < 2;
  });
  return (
    <div className="grid size-16 shrink-0 grid-cols-9 gap-px rounded-xl border-[3px] border-edge bg-white p-1" aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className={on ? "rounded-[1px] bg-ink" : ""} />
      ))}
    </div>
  );
}
