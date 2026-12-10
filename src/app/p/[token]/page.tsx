"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, DoorOpen, Moon, Pencil, Settings2, ShieldAlert, Volume2 } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { GiftBox } from "@/components/GiftBox";
import { ReactionBar, ReactionFloats, useReactionFloats } from "@/components/Reactions";
import { DrawShow } from "@/components/santa/DrawShow";
import { TutorialButton } from "@/components/Tutorial";
import { ToolPanel } from "@/components/tools/ToolPanel";
import { isToolId } from "@/lib/tools";
import { Details, rememberFlag, Reveal, useLocalFlag } from "@/components/santa/Reveal";
import { MatchWishlist, WishlistEditor } from "@/components/santa/Wishlist";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { SoundToggle } from "@/components/SoundToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CopyButton, Doodle, Phone, Sheet, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
import { useRoomLive } from "@/lib/client/live";
import { useJoinSound } from "@/lib/client/sound";
import { forgetSeat, saveSeat } from "@/lib/client/seats";
import type { PlayerView } from "@/lib/types";

function PlayerPage() {
  const { token } = useParams<{ token: string }>();
  const search = useSearchParams();
  const skipHat = search.get("gift") === "1";
  const t = useTranslations("lobby");
  const tc = useTranslations("common");
  const te = useTranslations("errors");
  const tw = useTranslations("wishlist");
  const [view, setView] = useState<PlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "settings" | "look">(null);
  const [ptab, setPtab] = useState<"match" | "theirs" | "mine">("match");
  const router = useRouter();
  const [opened, setOpened] = useLocalFlag(`partyroom:unwrapped:${token}`);
  const [sawHat, setSawHat] = useLocalFlag(`partyroom:hat:${token}`);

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
  // The host reset the draw: forget this device's unwrap, so the next draw plays the full show again.
  const backInLobby = view?.room.status === "lobby";
  useEffect(() => {
    if (!backInLobby || !(opened || sawHat)) return;
    setOpened(false);
    setSawHat(false);
    try {
      localStorage.removeItem(`partyroom:hidden:${token}`);
    } catch {}
  }, [backInLobby, opened, sawHat, setOpened, setSawHat, token]);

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
  const tool = isToolId(room.gameType) ? room.gameType : null;

  const sheets = (
    <>
      <Sheet open={sheet === "look"} onClose={() => setSheet(null)} title={t("changeLook")}>
        {/* Stays open so you can try a few; Done closes it. */}
        <AvatarPicker
          value={me.avatar}
          onChange={async (avatar) => {
            setView({ ...view, me: { ...me, avatar }, players: players.map((p) => (p.id === me.id ? { ...p, avatar } : p)) });
            const res = await api<PlayerView>(`/api/p/${token}`, { method: "PATCH", body: { avatar } });
            if (res.ok) setView(res.data);
            else load();
          }}
          size={64}
        />
        <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => setSheet(null)}>
          <Check className="size-5" strokeWidth={3} /> {t("done")}
        </button>
      </Sheet>

      <PlayerSettings
        key={`settings-${sheet === "settings"}`}
        open={sheet === "settings"}
        onClose={() => setSheet(null)}
        token={token}
        view={view}
        onLook={() => setSheet("look")}
        onRenamed={(v) => setView(v)}
        onLeft={() => {
          forgetSeat(token);
          router.replace("/");
        }}
      />
    </>
  );

  // Coin, dice, picker, wheel: one screen, no scrolling.
  if (tool)
    return (
      <>
        <ReactionFloats floats={reactions.floats} />
        <ToolPanel
          tool={tool}
          play={view.details.play ?? null}
          players={players}
          playUrl={`/api/p/${token}/play`}
          onPlayed={(play) => setView((v) => (v ? { ...v, details: { ...v.details, play } } : v))}
          top={
            <>
              <TopBar
                title={room.eventName}
                toggles={false}
                right={
                  <>
                    <TutorialButton game={tool} />
                    <button type="button" className="icon-btn size-10 sm:size-12" onClick={() => setSheet("settings")} aria-label={t("settings")} title={t("settings")}>
                      <Settings2 className="size-5" strokeWidth={2.5} />
                    </button>
                  </>
                }
              />
              <WhoStrip players={players} meId={me.id} onMe={() => setSheet("look")} />
            </>
          }
          bottom={
            <div className="-mx-4 shrink-0 border-t-[3px] border-edge bg-cream/95 px-4 py-1.5 md:-mx-8 md:px-8">
              <ReactionBar
                className="mx-auto max-w-md md:max-w-3xl"
                onReact={(e) => {
                  reactions.show(e, me);
                  sendReaction({ pid: me.id, e });
                }}
              />
            </div>
          }
        />
        {sheets}
      </>
    );

  return (
    <Phone size="md" fit className="pr-enter">
      <ReactionFloats floats={reactions.floats} />
      <AnimatePresence>
        {showing && (
        <DrawShow
          key="show"
          players={players}
          match={view.match}
          skipHat={skipHat || sawHat}
          onHatDone={() => rememberFlag(`partyroom:hat:${token}`)}
          onRevealed={() => rememberFlag(`partyroom:unwrapped:${token}`)}
          onClose={() => setOpened(true)}
        />
      )}
      </AnimatePresence>
      <TopBar
        title={room.eventName}
        toggles={false}
        right={
          <>
            <TutorialButton game="santa" />
            <button type="button" className="icon-btn size-10 sm:size-12" onClick={() => setSheet("settings")} aria-label={t("settings")} title={t("settings")}>
              <Settings2 className="size-5" strokeWidth={2.5} />
            </button>
          </>
        }
      />

      {/* After the gift is opened: one part at a time, so nothing scrolls. */}
      {drawn && opened && (
        <div className="mb-3 flex shrink-0 gap-1 rounded-2xl border-[3px] border-edge bg-white p-1" role="tablist">
          {(["match", "theirs", "mine"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={ptab === k}
              onClick={() => setPtab(k)}
              className={`h-10 min-w-0 flex-1 truncate rounded-xl px-1 font-display text-sm font-semibold sm:text-base ${ptab === k ? "bg-ink text-cream" : ""}`}
            >
              {t(`tab.${k}`)}
            </button>
          ))}
        </div>
      )}

      <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-3">
        {!drawn ? (
          <div className="flex h-full flex-col gap-4">
            <section className="flex min-h-0 flex-1 flex-col">
              <div className="mb-3 flex shrink-0 items-center justify-between">
                <h2 className="font-display text-xl font-semibold">{t("whosHere")}</h2>
                <span className="chip bg-mint">
                  <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {tc("live", { count: players.length })}
                </span>
              </div>
              <div className="-mx-2 grid min-h-0 grid-cols-4 content-start gap-3 overflow-y-auto px-2 pt-1 pb-2 sm:grid-cols-6">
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
                      {p.id === me.id ? (
                        <button type="button" onClick={() => setSheet("look")} aria-label={t("changeLook")} className="relative rounded-[18px] transition-transform active:scale-95">
                          <Avatar id={p.avatar} size={60} ring bob />
                          <span className="absolute -right-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full border-2 border-edge bg-orange text-white">
                            <Pencil className="size-3" strokeWidth={3} />
                          </span>
                        </button>
                      ) : (
                        <Avatar id={p.avatar} size={60} />
                      )}
                      <p className="mt-1 w-full truncate text-center text-xs font-bold">{p.id === me.id ? tc("you") : p.name}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
            <section className="card relative flex shrink-0 items-center gap-4 overflow-hidden bg-lilac p-4">
              <Doodle kind="sparkle" color="#ffd43b" className="absolute right-4 bottom-3 size-7" />
              <motion.div animate={{ rotate: [0, -6, 6, -3, 0] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 1.2 }} className="shrink-0">
                <GiftBox size={72} />
              </motion.div>
              <div className="min-w-0">
                <p className="font-display text-xl font-bold">{t("waitingTitle")}</p>
                <p className="text-sm font-semibold">{t("waitingBody")}</p>
              </div>
            </section>
            <div className="shrink-0 [&>div]:mt-0">
              <Details details={view.details} />
            </div>
          </div>
        ) : !opened || ptab === "match" ? (
          <>
            <Reveal token={token} match={view.match} details={view.details} matchWishlist={view.matchWishlist} open={opened} setOpen={setOpened} extras={false} />
            {opened && <Details details={view.details} />}
          </>
        ) : ptab === "theirs" ? (
          <MatchWishlist name={view.match?.name ?? ""} items={view.matchWishlist} due={view.details.wishlistDue} hidden={false} />
        ) : (
          <>
            <p className="mb-3 font-semibold text-ink-soft">{tw("hintAfter")}</p>
            <WishlistEditor
              key={view.wishlistLocked ? "locked" : "open"}
              token={token}
              initial={view.wishlist}
              locked={view.wishlistLocked}
              due={view.details.wishlistDue}
              onSaved={(items) => setView((v) => (v ? { ...v, wishlist: items } : v))}
            />
          </>
        )}
      </div>

      {/* Reactions and your private link, as the screen's last row. */}
      <div className="-mx-4 -mb-4 shrink-0 border-t-[3px] border-edge bg-cream/95 px-4 pt-1.5 pb-2 md:-mx-8 md:px-8">
        <ReactionBar
          className="mx-auto max-w-md md:max-w-3xl"
          onReact={(e) => {
            reactions.show(e, me);
            sendReaction({ pid: me.id, e });
          }}
        />
        <div className="mx-auto mt-1 flex max-w-md items-center gap-2 border-t-2 border-dashed border-edge/25 pt-1.5 md:max-w-3xl">
          <ShieldAlert className="size-4 shrink-0 text-cherry" />
          <p className="min-w-0 flex-1 truncate text-xs font-bold">{tc("keepPrivate")}</p>
          <CopyButton text={link} label={tc("copyMyLink")} className="btn btn-sm btn-dark h-9 shrink-0" />
        </div>
      </div>

      {sheets}
    </Phone>
  );
}

/** A one-line "who's here" for tool rooms: avatars in a row, yours first with a pencil. */
function WhoStrip({ players, meId, onMe }: { players: PlayerView["players"]; meId: string; onMe: () => void }) {
  const tt = useTranslations("tools");
  const tl = useTranslations("lobby");
  const ordered = [...players].sort((a, b) => (a.id === meId ? -1 : b.id === meId ? 1 : 0));
  const shown = ordered.slice(0, 7);
  return (
    <div className="mb-3 flex shrink-0 items-center gap-2">
      <div className="flex min-w-0 flex-1 items-center -space-x-2">
        {shown.map((p) =>
          p.id === meId ? (
            <button key={p.id} type="button" onClick={onMe} className="relative z-10 shrink-0 rounded-[14px]" aria-label={tl("changeLook")}>
              <Avatar id={p.avatar} size={44} ring />
              <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-edge bg-orange text-white">
                <Pencil className="size-2.5" strokeWidth={3} />
              </span>
            </button>
          ) : (
            <Avatar key={p.id} id={p.avatar} size={40} className="shrink-0" />
          ),
        )}
        {players.length > shown.length && <span className="chip relative ml-3 shrink-0">+{players.length - shown.length}</span>}
      </div>
      <span className="chip shrink-0 bg-mint">
        <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {tt("here", { count: players.length })}
      </span>
    </div>
  );
}

/** Sound, theme, look, name and leaving, out of the header so the title fits on phones. */
function PlayerSettings({
  open,
  onClose,
  token,
  view,
  onLook,
  onRenamed,
  onLeft,
}: {
  open: boolean;
  onClose: () => void;
  token: string;
  view: PlayerView;
  onLook: () => void;
  onRenamed: (v: PlayerView) => void;
  onLeft: () => void;
}) {
  const t = useTranslations("lobby");
  const te = useTranslations("errors");
  const lobby = view.room.status === "lobby";
  const [name, setName] = useState(view.me.name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const errText = (c: string) => (te.has(c) ? te(c) : te("generic"));
  const changed = name.trim() && name.trim() !== view.me.name;

  async function rename() {
    setBusy(true);
    setError(null);
    const res = await api<PlayerView>(`/api/p/${token}`, { method: "PATCH", body: { name } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onRenamed(res.data);
  }
  async function leave() {
    setBusy(true);
    const res = await api(`/api/p/${token}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onLeft();
  }

  const row = "flex w-full items-center gap-3 rounded-2xl border-[3px] border-edge bg-white px-4 py-3 text-left";
  return (
    <Sheet open={open} onClose={onClose} title={t("settings")}>
      <div className="space-y-3">
        <button type="button" className={`${row} transition-transform active:scale-[0.98]`} onClick={onLook}>
          <Avatar id={view.me.avatar} size={44} alive={false} />
          <span className="flex-1 font-display text-lg font-semibold">{t("changeLook")}</span>
          <ChevronRight className="size-5" strokeWidth={2.75} />
        </button>

        {lobby && (
          <form
            className="rounded-2xl border-[3px] border-edge bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (changed && !busy) rename();
            }}
          >
            <label htmlFor="me-name" className="label">
              {t("yourName")}
            </label>
            <div className="flex gap-2">
              <input id="me-name" className="input h-12 min-w-0" maxLength={20} value={name} onChange={(e) => (setName(e.target.value), setError(null))} />
              <button className="btn btn-sm h-12 shrink-0" disabled={!changed || busy}>
                {t("saveName")}
              </button>
            </div>
          </form>
        )}

        <div className={row}>
          <Volume2 className="size-5 shrink-0" strokeWidth={2.5} />
          <span className="flex-1 font-display text-lg font-semibold">{t("sound")}</span>
          <SoundToggle className="size-10" />
        </div>
        <div className={row}>
          <Moon className="size-5 shrink-0" strokeWidth={2.5} />
          <span className="flex-1 font-display text-lg font-semibold">{t("theme")}</span>
          <ThemeToggle className="size-10" />
        </div>

        {error && <p className="font-bold text-cherry">{errText(error)}</p>}

        {lobby && (
          <button
            type="button"
            className={`btn w-full ${confirmLeave ? "bg-cherry text-white" : "text-cherry"}`}
            disabled={busy}
            onClick={() => (confirmLeave ? leave() : setConfirmLeave(true))}
          >
            <DoorOpen className="size-5" strokeWidth={2.5} /> {confirmLeave ? t("leaveConfirm") : t("leave")}
          </button>
        )}
        {lobby && confirmLeave && <p className="text-center text-sm font-semibold text-ink-soft">{t("leaveHint")}</p>}
      </div>
    </Sheet>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading size="md" />}>
      <PlayerPage />
    </Suspense>
  );
}
