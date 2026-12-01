"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Clock, Eye, EyeOff, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Avatar } from "@/components/avatars";
import { GiftBox } from "@/components/GiftBox";
import { formatDay, formatDue } from "@/components/santa/HostSetup";
import { MatchWishlist } from "@/components/santa/Wishlist";
import { Confetti, Doodle, Sticker } from "@/components/ui";
import { play } from "@/lib/client/sound";
import { formatMoney } from "@/lib/santa";
import type { PublicPlayer, PublicSettings, WishItem } from "@/lib/types";

/** Per-link memory on this device: was the gift unwrapped, is the name hidden. Client-only (rendered after data loads). */
export function useLocalFlag(key: string): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  return [
    value,
    (v: boolean) => {
      setValue(v);
      try {
        if (v) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {}
    },
  ];
}

/** Set a per-link flag without re-rendering (the next visit reads it). */
export function rememberFlag(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {}
}

/** The player's match: tap the gift to unwrap, then a hide toggle for showing the phone around. */
export function Reveal({
  token,
  match,
  details,
  matchWishlist,
  open,
  setOpen,
  extras = true,
}: {
  token: string;
  match: PublicPlayer | null;
  details: PublicSettings;
  matchWishlist: WishItem[] | null;
  /** Unwrapped on this device; owned by the page so the full-screen show can set it. */
  open: boolean;
  setOpen: (v: boolean) => void;
  /** Also show the details and their wishlist under the match (pages with tabs show those separately). */
  extras?: boolean;
}) {
  const t = useTranslations("reveal");
  const [hidden, setHidden] = useLocalFlag(`partyroom:hidden:${token}`);
  const [celebrate, setCelebrate] = useState(false);

  if (!match) {
    return <section className="card bg-lilac p-5 text-center font-display text-xl font-semibold">{t("noMatch")}</section>;
  }

  return (
    <>
      <Confetti active={celebrate} count={60} />
      <AnimatePresence mode="wait">
        {!open ? (
          <motion.button
            key="gift"
            type="button"
            aria-label={t("tapAria")}
            onClick={() => {
              play("unwrap");
              setOpen(true);
              setCelebrate(true);
            }}
            exit={{ scale: 1.25, opacity: 0, rotate: 8, transition: { duration: 0.25 } }}
            className="card relative flex w-full flex-col items-center overflow-hidden bg-pink px-4 pt-8 pb-6"
          >
            <Sticker className="absolute top-3 left-3" tilt={-8}>
              {t("secret")}
            </Sticker>
            <Doodle kind="burst" color="#ff962e" className="absolute top-6 right-6 size-10" />
            <motion.div animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
              <GiftBox size={170} />
            </motion.div>
            <p className="mt-3 font-display text-2xl font-bold">{t("tapTitle")}</p>
            <p className="font-semibold">{t("tapBody")}</p>
          </motion.button>
        ) : (
          <motion.section
            key="match"
            initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="card relative bg-mint p-5 text-center"
          >
            <button
              type="button"
              className="icon-btn absolute top-3 right-3 size-10"
              onClick={() => setHidden(!hidden)}
              aria-label={hidden ? t("show") : t("hide")}
              aria-pressed={hidden}
            >
              {hidden ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
            </button>
            <p className="px-10 font-hand text-2xl">{t("for")}</p>
            <div className="relative mx-auto mt-3 w-fit">
              <Avatar id={hidden ? "snowman" : match.avatar} size={132} bob={!hidden} className={hidden ? "blur-lg" : ""} />
              <Doodle kind="star" color="#ffd43b" className="absolute -top-4 -right-6 size-11 rotate-12" />
            </div>
            <div className="relative mx-auto mt-3 w-fit max-w-full">
              {/* When hidden, the real name is not in the page at all. */}
              <p className={`font-display text-5xl font-bold break-words ${hidden ? "blur-sm select-none" : ""}`}>{hidden ? t("someone") : match.name}</p>
              {!hidden && <Doodle kind="underline" color="#ff962e" className="absolute -bottom-2 left-0 h-3 w-full" />}
            </div>
            {hidden && <p className="mt-2 text-sm font-bold text-ink-soft">{t("hidden")}</p>}
          </motion.section>
        )}
      </AnimatePresence>

      {open && extras && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Details details={details} />
          <h2 className="mt-7 mb-3 font-display text-2xl font-semibold">{hidden ? t("wishlistTitleHidden") : t("wishlistTitle", { name: match.name })}</h2>
          <MatchWishlist name={match.name} items={matchWishlist} due={details.wishlistDue} hidden={hidden} />
        </motion.div>
      )}
    </>
  );
}

/** Budget, dates and the host's note. Shown on the reveal and in the lobby. */
export function Details({ details }: { details: PublicSettings }) {
  const t = useTranslations("reveal");
  const tiles: [React.ReactNode, string, string, string][] = [];
  if (details.budget) tiles.push([<Wallet key="w" className="size-3.5" />, t("budget"), t("budgetValue", { amount: formatMoney(details.budget) }), "bg-butter"]);
  if (details.exchangeDate) tiles.push([<CalendarDays key="c" className="size-3.5" />, t("exchange"), formatDay(details.exchangeDate), "bg-peach"]);
  if (details.wishlistDue) tiles.push([<Clock key="d" className="size-3.5" />, t("wishlistDue"), formatDue(details.wishlistDue), "bg-sky"]);
  if (!tiles.length && !details.note) return null;

  return (
    <div className="mt-5">
      {tiles.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {tiles.map(([icon, label, value, bg]) => (
            <div key={label} className={`tile min-w-0 p-3 ${bg}`}>
              <p className="flex items-center gap-1 text-xs font-bold text-ink-soft uppercase">
                {icon} {label}
              </p>
              <p className="font-display text-xl leading-tight font-bold break-words">{value}</p>
            </div>
          ))}
        </div>
      )}
      {details.note && (
        <div className="relative mt-4 rounded-2xl border-[3px] border-edge bg-white p-3 pt-4 shadow-pop-sm">
          <Sticker className="absolute -top-3 left-3 text-base" tilt={-3} color="bg-lilac">
            {t("fromHost")}
          </Sticker>
          <p className="font-hand text-xl break-words">{details.note}</p>
        </div>
      )}
    </div>
  );
}
