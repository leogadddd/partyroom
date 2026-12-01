"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Eye, EyeOff, Gift, ShieldAlert, Wallet } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Confetti, CopyButton, Doodle, Phone, Sticker, TopBar } from "@/components/ui";
import { WishlistEditor, WishlistView } from "@/components/Wishlist";
import { GiftBox } from "@/components/GiftBox";
import { fmtDate, LATE_JOINERS, MATCH, money, MY_WISHLIST, PLAYERS, playerLink, ROOM, type Player } from "@/lib/mock";

const ME: Player = { id: "me", name: "Sam", avatar: "polarbear", isManual: false, linkSent: true, wishlist: 2 };
const MY_LINK = playerLink("me");

function PlayerPage() {
  const params = useSearchParams();
  const stage = (params.get("stage") ?? "lobby") as "lobby" | "drawn" | "locked" | "empty";
  const isNew = params.get("new") === "1";
  const drawn = stage !== "lobby";

  return (
    <Phone>
      <TopBar title={ROOM.eventName} right={<Avatar id={ME.avatar} size={44} />} />
      {isNew && <PrivateLinkBanner />}
      {drawn ? <Reveal empty={stage === "empty"} /> : <Lobby />}

      <section className="mt-9">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">My wishlist</h2>
          <span className="font-hand text-lg text-ink-soft">exactly 3 things</span>
        </div>
        <WishlistEditor initial={MY_WISHLIST} locked={stage === "locked"} due={ROOM.wishlistDue} />
      </section>

      {/* always-visible "copy my link" */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-edge bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <ShieldAlert className="size-5 shrink-0 text-cherry" />
          <p className="flex-1 text-sm leading-tight font-bold">This link is you. Keep it private.</p>
          <CopyButton text={MY_LINK} label="Copy my link" className="btn btn-sm btn-dark" />
        </div>
      </div>
    </Phone>
  );
}

function PrivateLinkBanner() {
  return (
    <section className="card relative mb-6 bg-pink p-4">
      <Sticker className="absolute -top-4 right-3" tilt={5} color="bg-white">
        shhh!
      </Sticker>
      <p className="font-display text-xl font-bold">You&apos;re in, {ME.name}!</p>
      <p className="mt-1 font-semibold">
        This page is your private link. Bookmark it, or copy it to open on another device. Anyone with it can see your match.
      </p>
    </section>
  );
}

function Lobby() {
  const [here, setHere] = useState<Player[]>([...PLAYERS.slice(0, 6), ME]);
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      if (i >= LATE_JOINERS.length) return clearInterval(t);
      const p = LATE_JOINERS[i++];
      setHere((h) => [...h, p]);
    }, 3500);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <section className="card relative overflow-hidden bg-lilac p-5 text-center">
        <Doodle kind="sparkle" color="#fff" className="absolute top-3 left-4 size-6" />
        <Doodle kind="sparkle" color="#ffd43b" className="absolute right-6 bottom-4 size-8" />
        <motion.div animate={{ rotate: [0, -6, 6, -3, 0] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 1.2 }} className="mx-auto w-fit">
          <GiftBox size={110} />
        </motion.div>
        <p className="mt-2 font-display text-2xl font-bold">Waiting for the draw</p>
        <p className="font-semibold">Fill in your wishlist while the host gathers everyone.</p>
      </section>

      <div className="mt-6 mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Who&apos;s here</h2>
        <span className="chip bg-mint">
          <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {here.length} live
        </span>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <AnimatePresence>
          {here.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 18 }}
              className="flex flex-col items-center"
            >
              <Avatar id={p.avatar} size={64} ring={p.id === "me"} />
              <p className="mt-1 w-full truncate text-center text-xs font-bold">{p.id === "me" ? "You" : p.name}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

function Reveal({ empty }: { empty: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const match = MATCH.player;

  return (
    <>
      <Confetti active={open} count={50} />
      <AnimatePresence mode="wait">
        {!open ? (
          <motion.button
            key="gift"
            onClick={() => setOpen(true)}
            exit={{ scale: 1.3, opacity: 0, rotate: 8 }}
            className="card relative flex w-full flex-col items-center overflow-hidden bg-pink px-4 pt-6 pb-5"
          >
            <Sticker className="absolute top-3 left-3" tilt={-8}>
              it&apos;s a secret
            </Sticker>
            <Doodle kind="burst" color="#ff962e" className="absolute top-6 right-6 size-10" />
            <motion.div animate={{ y: [0, -8, 0], rotate: [0, -3, 3, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
              <GiftBox size={170} />
            </motion.div>
            <p className="mt-3 font-display text-2xl font-bold">Names are drawn!</p>
            <p className="font-semibold">Tap the gift to see who you&apos;re shopping for</p>
          </motion.button>
        ) : (
          <motion.section
            key="match"
            initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="card relative bg-mint p-5 text-center"
          >
            <button className="icon-btn absolute top-3 right-3 size-10" onClick={() => setHidden((h) => !h)} aria-label={hidden ? "Show name" : "Hide name"}>
              {hidden ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
            </button>
            <p className="px-10 font-hand text-2xl">you&apos;re the Secret Santa for…</p>
            <div className="relative mx-auto mt-3 w-fit">
              <Avatar id={match.avatar} size={132} className={hidden ? "blur-xl" : ""} />
              <Doodle kind="star" color="#ffd43b" className="absolute -top-4 -right-6 size-11 rotate-12" />
            </div>
            <div className="relative mx-auto mt-3 w-fit">
              <p className={`font-display text-5xl font-bold ${hidden ? "select-none blur-md" : ""}`}>{hidden ? "Someone" : match.name}</p>
              {!hidden && <Doodle kind="underline" color="#ff962e" className="absolute -bottom-2 left-0 h-3 w-full" />}
            </div>
            {hidden && <p className="mt-2 text-sm font-bold text-ink-soft">Hidden. Tap the eye to show again.</p>}
          </motion.section>
        )}
      </AnimatePresence>

      {open && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="tile bg-butter p-3">
              <p className="flex items-center gap-1 text-xs font-bold text-ink-soft uppercase">
                <Wallet className="size-3.5" /> Budget
              </p>
              <p className="font-display text-2xl font-bold">{money(ROOM.budget)} max</p>
            </div>
            <div className="tile bg-peach p-3">
              <p className="flex items-center gap-1 text-xs font-bold text-ink-soft uppercase">
                <CalendarDays className="size-3.5" /> Exchange
              </p>
              <p className="font-display text-2xl font-bold">{fmtDate(ROOM.exchangeDate)}</p>
            </div>
          </div>
          {ROOM.note && (
            <div className="relative mt-3 rounded-2xl border-[3px] border-edge bg-white p-3 pt-4 shadow-pop-sm">
              <Sticker className="absolute -top-3 left-3 text-base" tilt={-3} color="bg-lilac">
                from the host
              </Sticker>
              <p className="font-hand text-xl">{ROOM.note}</p>
            </div>
          )}

          <h2 className="mt-7 mb-3 font-display text-2xl font-semibold">
            {hidden ? "Their" : `${match.name}'s`} wishlist
          </h2>
          {empty ? (
            <div className="rounded-2xl border-[3px] border-dashed border-edge/50 bg-white/60 p-5 text-center">
              <Gift className="mx-auto size-10 text-ink-soft" />
              <p className="mt-2 font-display text-lg font-semibold">{hidden ? "They haven't" : `${match.name} hasn't`} added a wishlist yet</p>
              <p className="font-semibold text-ink-soft">Wishlists are due {fmtDate(ROOM.wishlistDue, true)}. Check back soon!</p>
            </div>
          ) : (
            <WishlistView items={MATCH.wishlist} />
          )}
        </motion.div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <PlayerPage />
    </Suspense>
  );
}
