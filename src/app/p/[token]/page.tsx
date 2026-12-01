"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Pencil, ShieldAlert } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { GiftBox } from "@/components/GiftBox";
import { ReactionBar, ReactionFloats, useReactionFloats } from "@/components/Reactions";
import { DrawShow } from "@/components/santa/DrawShow";
import { Details, Reveal, useLocalFlag } from "@/components/santa/Reveal";
import { WishlistEditor } from "@/components/santa/Wishlist";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { CopyButton, Doodle, Phone, Sheet, Sticker, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
import { useRoomLive } from "@/lib/client/live";
import { useJoinSound } from "@/lib/client/sound";
import { forgetSeat, saveSeat } from "@/lib/client/seats";
import type { PlayerView } from "@/lib/types";

function PlayerPage() {
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
  const isNew = search.get("new") === "1";
  const skipHat = search.get("gift") === "1";
  const t = useTranslations("lobby");
  const tc = useTranslations("common");
  const te = useTranslations("errors");
  const tw = useTranslations("wishlist");
  const [view, setView] = useState<PlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lookOpen, setLookOpen] = useState(false);
  const [opened, setOpened] = useLocalFlag(`partyroom:unwrapped:${token}`);

  const load = useCallback(async () => {
    const res = await api<PlayerView>(`/api/p/${token}`);
    if (res.ok) {
      setView(res.data);
      setError(null);
      const { me, room } = res.data;
      saveSeat({ kind: "player", token, code: room.code, eventName: room.eventName, name: me.name, avatar: me.avatar, expiresAt: room.expiresAt });
    } else {
      setError(res.error);
      if (res.status === 404 || res.status === 410) forgetSeat(token);
    }
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  const reactions = useReactionFloats(view?.players ?? []);
  const sendReaction = useRoomLive(view?.room.id, load, reactions.receive);
  useJoinSound(view?.room.status === "lobby" ? view.players.length : undefined);

  if (error === "room_ended") return <RoomEnded />;
  if (error === "player_not_found" || error === "not_found") return <RoomEnded kind="missing" />;
  if (!view) {
    if (error)
      return (
        <Phone size="md">
          <TopBar />
          <p className="mt-10 rounded-2xl border-[3px] border-edge bg-cherry p-4 font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>
          <button className="btn mt-4 w-full" onClick={load}>
            {tc("tryAgain")}
          </button>
        </Phone>
      );
    return <Loading size="md" />;
  }

  const { me, room, players } = view;
  const link = `${window.location.origin}/p/${token}`;
  const drawn = room.status === "drawn";
  // Every phone gets the full-screen draw the first time it sees the names drawn.
  const showing = drawn && !opened;

  return (
    <Phone size="md" className="pr-enter pb-44">
      <ReactionFloats floats={reactions.floats} />
      {showing && <DrawShow players={players} match={view.match} skipHat={skipHat} onClose={() => setOpened(true)} />}
      <TopBar
        title={room.eventName}
        right={
          <button onClick={() => setLookOpen(true)} aria-label={t("changeLook")} className="relative">
            <Avatar id={me.avatar} size={44} />
            <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-edge bg-white">
              <Pencil className="size-2.5" strokeWidth={3} />
            </span>
          </button>
        }
      />

      <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
        <div>
          {isNew && (
            <section className="card relative mb-6 bg-pink p-4">
              <Sticker className="absolute -top-4 right-3" tilt={5} color="bg-white">
                {t("shhh")}
              </Sticker>
              <p className="font-display text-xl font-bold">{t("welcomeTitle", { name: me.name })}</p>
              <p className="mt-1 font-semibold">{t("welcomeBody")}</p>
            </section>
          )}

          {drawn ? (
            <Reveal token={token} match={view.match} details={view.details} matchWishlist={view.matchWishlist} open={opened} setOpen={setOpened} />
          ) : (
            <>
              <section className="card relative overflow-hidden bg-lilac p-5 text-center">
                <Doodle kind="sparkle" color="#fff" className="absolute top-3 left-4 size-6" />
                <Doodle kind="sparkle" color="#ffd43b" className="absolute right-6 bottom-4 size-8" />
                <motion.div animate={{ rotate: [0, -6, 6, -3, 0] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 1.2 }} className="mx-auto w-fit">
                  <GiftBox size={110} />
                </motion.div>
                <p className="mt-2 font-display text-2xl font-bold">{t("waitingTitle")}</p>
                <p className="font-semibold">{t("waitingBody")}</p>
              </section>
              <Details details={view.details} />
            </>
          )}

          {/* Wishlists come after the draw, once you've opened your gift. */}
          {drawn && opened && (
          <section className="mt-8">
            <h2 className="font-display text-2xl font-semibold">{tw("mine")}</h2>
            <p className="mb-3 font-semibold text-ink-soft">{tw("hintAfter")}</p>
            <WishlistEditor
              key={view.wishlistLocked ? "locked" : "open"}
              token={token}
              initial={view.wishlist}
              locked={view.wishlistLocked}
              due={view.details.wishlistDue}
              onSaved={(items) => setView((v) => (v ? { ...v, wishlist: items } : v))}
            />
          </section>
          )}
        </div>

        <div>
          <div className="mt-6 mb-3 flex items-center justify-between md:mt-0">
            <h2 className="font-display text-xl font-semibold">{t("whosHere")}</h2>
            <span className="chip bg-mint">
              <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {tc("live", { count: players.length })}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <AnimatePresence>
              {players.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 18 }}
                  className="flex flex-col items-center"
                >
                  <Avatar id={p.avatar} size={64} ring={p.id === me.id} bob={p.id === me.id} />
                  <p className="mt-1 w-full truncate text-center text-xs font-bold">{p.id === me.id ? tc("you") : p.name}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <p className="mt-4 text-center font-hand text-lg text-ink-soft">{t("tapToChange")}</p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-edge bg-cream/95 px-4 py-2 backdrop-blur">
        <ReactionBar
          className="mx-auto max-w-md md:max-w-3xl md:px-4"
          onReact={(e) => {
            reactions.show(e, me);
            sendReaction({ pid: me.id, e });
          }}
        />
        <div className="mx-auto mt-1 flex max-w-md items-center gap-3 border-t-2 border-dashed border-edge/25 pt-2 md:max-w-3xl md:px-4">
          <ShieldAlert className="size-5 shrink-0 text-cherry" />
          <p className="flex-1 text-sm leading-tight font-bold">{tc("keepPrivate")}</p>
          <CopyButton text={link} label={tc("copyMyLink")} className="btn btn-sm btn-dark" />
        </div>
      </div>

      <Sheet open={lookOpen} onClose={() => setLookOpen(false)} title={t("changeLook")}>
        <AvatarPicker
          value={me.avatar}
          onChange={async (avatar) => {
            setView({ ...view, me: { ...me, avatar }, players: players.map((p) => (p.id === me.id ? { ...p, avatar } : p)) });
            setLookOpen(false);
            const res = await api<PlayerView>(`/api/p/${token}`, { method: "PATCH", body: { avatar } });
            if (res.ok) setView(res.data);
            else load();
          }}
          size={64}
        />
      </Sheet>
    </Phone>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading size="md" />}>
      <PlayerPage />
    </Suspense>
  );
}
