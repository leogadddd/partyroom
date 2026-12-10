"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, EyeOff, Gamepad2, LockKeyhole, Maximize, Play, Smartphone, Volume2, X } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Avatar } from "@/components/avatars";
import { DrawAnimation } from "@/components/DrawAnimation";
import { ToolStage } from "@/components/tools/ToolStage";
import { GAMES } from "@/lib/games";
import { isToolId } from "@/lib/tools";
import { REACTIONS, ReactionFloats, useReactionFloats } from "@/components/Reactions";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { CopyButton, Doodle, FloatingDoodles, Sheet, Sticker } from "@/components/ui";
import { api } from "@/lib/client/api";
import { useRoomLive } from "@/lib/client/live";
import { play, useJoinSound } from "@/lib/client/sound";
import type { PublicPlayer, TvView } from "@/lib/types";

/** Big soft colour blobs drifting behind everything, plus a slow sunburst. */
function MovingBackground() {
  const blobs = [
    { c: "var(--color-pink)", x0: "-10vw", y0: "-10vh", x1: "20vw", y1: "15vh", d: "19s", pos: "top-0 left-0" },
    { c: "var(--color-sky)", x0: "10vw", y0: "0vh", x1: "-15vw", y1: "20vh", d: "23s", pos: "top-0 right-0" },
    { c: "var(--color-butter)", x0: "0vw", y0: "10vh", x1: "25vw", y1: "-15vh", d: "27s", pos: "bottom-0 left-[10%]" },
    { c: "var(--color-mint)", x0: "0vw", y0: "0vh", x1: "-20vw", y1: "-20vh", d: "21s", pos: "bottom-0 right-[5%]" },
    { c: "var(--color-lilac)", x0: "-5vw", y0: "5vh", x1: "10vw", y1: "-10vh", d: "25s", pos: "top-1/3 left-1/3" },
  ];
  return (
    <div aria-hidden className="paper pointer-events-none fixed inset-0 overflow-hidden">
      <div className="pr-sunburst absolute top-1/2 left-1/2 size-[180vmax] -translate-x-1/2 -translate-y-1/2" />
      {blobs.map((b, i) => (
        <span
          key={i}
          className={`pr-blob absolute ${b.pos}`}
          style={{ background: b.c, ["--x0" as string]: b.x0, ["--y0" as string]: b.y0, ["--x1" as string]: b.x1, ["--y1" as string]: b.y1, ["--d" as string]: b.d }}
        />
      ))}
      <FloatingDoodles />
    </div>
  );
}

/** "Mia joined!" bubbles as guests arrive. */
function useArrivals(players: PublicPlayer[] | undefined) {
  const seen = useRef<Set<string> | null>(null);
  const [arrivals, setArrivals] = useState<PublicPlayer[]>([]);
  useEffect(() => {
    if (!players) return;
    if (!seen.current) {
      seen.current = new Set(players.map((p) => p.id));
      return;
    }
    const fresh = players.filter((p) => !seen.current!.has(p.id));
    fresh.forEach((p) => seen.current!.add(p.id));
    if (!fresh.length) return;
    setArrivals((a) => [...a, ...fresh].slice(-4));
    // Not cleared on the next refetch, or a quick update would leave the bubble stuck.
    setTimeout(() => setArrivals((a) => a.filter((x) => !fresh.includes(x))), 3000);
  }, [players]);
  return arrivals;
}

/**
 * The TV is laid out once on a fixed canvas, then scaled to the window, so it
 * looks the same full screen, in a browser window with its bars, or on a 4K TV.
 * The canvas keeps the window's shape (no letterboxing): only its scale changes.
 * Fixed overlays must stay outside, since a transform re-anchors `fixed`.
 */
const CANVAS = { w: 1600, h: 960 };
function subscribeResize(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}
function FitCanvas({ children }: { children: ReactNode }) {
  const size = useSyncExternalStore(
    subscribeResize,
    () => `${window.innerWidth}x${window.innerHeight}`,
    () => `${CANVAS.w}x${CANVAS.h}`,
  );
  const [vw, vh] = size.split("x").map(Number);
  const scale = Math.min(vw / CANVAS.w, vh / CANVAS.h);
  return (
    <div className="absolute inset-0 z-10 overflow-hidden">
      <div style={{ width: vw / scale, height: vh / scale, transform: `scale(${scale})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}

/** Fewer, bigger faces while the room is small; more, smaller ones as it fills up. */
function crowd(n: number) {
  if (n <= 10) return { size: 128, cols: "grid-cols-5", text: "text-2xl" };
  if (n <= 18) return { size: 96, cols: "grid-cols-6", text: "text-xl" };
  return { size: 72, cols: "grid-cols-8", text: "text-lg" };
}

function TvScreen() {
  const { token } = useParams<{ token: string }>();
  const t = useTranslations("tv");
  const tt = useTranslations("tools");
  const tg = useTranslations("games");
  const [view, setView] = useState<TvView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [drawShow, setDrawShow] = useState(false);
  const [controls, setControls] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const prevStatus = useRef<string | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    const res = await api<TvView>(`/api/h/${token}/tv`);
    if (res.ok) {
      setView(res.data);
      setError(null);
    } else setError(res.error);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const reactions = useReactionFloats(view?.players ?? []);
  useRoomLive(view?.room.id, load, reactions.receive);
  useJoinSound(view?.room.status === "lobby" ? view.players.length : undefined);
  const arrivals = useArrivals(view?.players);

  // The draw happens on the host's phone; the TV plays the show when it hears about it.
  useEffect(() => {
    const s = view?.room.status ?? null;
    if (prevStatus.current === "lobby" && s === "drawn") setDrawShow(true);
    prevStatus.current = s;
  }, [view?.room.status]);

  if (error === "room_ended") return <RoomEnded />;
  if (error === "host_not_found" || error === "not_found") return <RoomEnded kind="missing" />;
  if (!view) return <Loading size="lg" />;

  const { room, players } = view;
  const origin = window.location.origin;
  const joinUrl = `${origin}/j/${room.code}`;
  const lobby = room.status === "lobby";
  const tool = isToolId(room.gameType) ? room.gameType : null;

  function start() {
    setStarted(true);
    play("tada");
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function exit() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    window.close();
    // If this tab wasn't opened as a popup, close() does nothing: go back instead.
    setTimeout(() => router.push(`/h/${token}`), 150);
  }

  return (
    <main className="relative h-dvh overflow-hidden">
      <MovingBackground />
      {/* While guests are scanning, reactions keep to the right of the QR card. */}
      <ReactionFloats floats={reactions.floats} big range={lobby ? [48, 96] : [4, 96]} />
      {drawShow && (
        <DrawAnimation
          players={players}
          finale={
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
              <h2 className="font-display text-7xl font-bold">{t("drawnTitle")}</h2>
              <p className="mt-3 flex items-center justify-center gap-2 font-display text-3xl font-semibold">
                <Smartphone className="size-8" strokeWidth={2.5} /> {t("drawnBody")}
              </p>
              <button className="btn mt-6" onClick={() => setDrawShow(false)}>
                {t("close")}
              </button>
            </motion.div>
          }
        />
      )}

      <div className="absolute top-5 right-5 z-20 flex gap-2">
        <button className="icon-btn" onClick={() => setControls(true)} aria-label={t("controls")} title={t("controls")}>
          <Gamepad2 className="size-5" strokeWidth={2.75} />
        </button>
        <button className="icon-btn" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} aria-label={t("fullscreen")} title={t("fullscreen")}>
          <Maximize className="size-5" strokeWidth={2.75} />
        </button>
        <button className="icon-btn" onClick={exit} aria-label={t("exit")} title={t("exit")}>
          <X className="size-5" strokeWidth={2.75} />
        </button>
      </div>

      <FitCanvas>
      <div className="flex h-full flex-col p-12">
        <div className="flex flex-wrap items-end gap-4 pr-32">
          <h1 className="font-display text-8xl leading-none font-bold">{room.eventName}</h1>
          <Sticker tilt={-5} className="mb-2 text-2xl">
            {tool ? tg(`${tool}.name`) : t("secret")}
          </Sticker>
        </div>

        <div className="mt-10 grid min-h-0 flex-1 grid-cols-[auto_1fr] grid-rows-[minmax(0,1fr)] gap-12">
          <motion.section
            initial={{ rotate: -2 }}
            animate={{ rotate: [-2, 1.5, -2] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="card relative flex flex-col items-center self-start bg-sky p-10"
          >
            {lobby ? (
              <>
                <Sticker className="absolute -top-5 -left-4 text-2xl" tilt={-8} color="bg-pink">
                  {t("joinTitle")}
                </Sticker>
                <div className="qr-paper rounded-3xl border-[4px] border-edge p-5 shadow-pop">
                  <QRCodeSVG value={joinUrl} size={280} fgColor="#231b16" />
                </div>
                <p className="mt-6 text-2xl font-bold">{t("scan", { site: new URL(origin).host })}</p>
                <p className="font-display text-8xl font-bold tracking-wider">{room.code}</p>
                {room.locked && (
                  <p className="mt-4 flex items-center gap-2 rounded-full border-[3px] border-edge bg-butter px-5 py-2 font-display text-2xl font-semibold shadow-pop-sm">
                    <LockKeyhole className="size-6" strokeWidth={2.5} /> {t("locked")}
                  </p>
                )}
              </>
            ) : (
              <div className="px-6 py-10 text-center">
                <Doodle kind="star" color="#ffd43b" className="mx-auto size-24" />
                <p className="font-display text-7xl font-bold">{t("drawnTitle")}</p>
                <p className="mt-3 text-2xl font-bold">{t("drawnBody")}</p>
              </div>
            )}
          </motion.section>

          {tool ? (
            <section className="flex h-full min-h-0 min-w-0 flex-col">
              <div className="card min-h-0 flex-1 bg-white/80 p-6 backdrop-blur">
                <ToolStage tool={tool} play={view.details.play ?? null} big who={(by) => (by === "host" ? tt("host") : (players.find((p) => p.id === by)?.name ?? null))} />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="font-display text-2xl font-semibold">{players.length ? t("here", { count: players.length }) : t("empty")}</span>
                {players.map((p) => (
                  <motion.span key={p.id} layout initial={{ scale: 0.3 }} animate={{ scale: 1 }} className="chip gap-2 py-1 pr-3 pl-1 text-lg">
                    <Avatar id={p.avatar} size={40} />
                    {p.name}
                  </motion.span>
                ))}
              </div>
            </section>
          ) : (
          <section className="flex h-full min-h-0 min-w-0 flex-col">
            <p className="mb-6 shrink-0 font-display text-4xl font-semibold">
              {players.length ? t("here", { count: players.length }) : t("empty")}
            </p>
            <div className={`grid min-h-0 content-start gap-6 overflow-y-auto px-3 pt-2 pb-4 [scrollbar-width:none] ${crowd(players.length).cols}`}>
              <AnimatePresence>
                {players.map((p, i) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ scale: 0.2, opacity: 0, rotate: -20, y: 40 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0, y: 0 }}
                    exit={{ scale: 0.2, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 280, damping: 14 }}
                    className="flex flex-col items-center"
                  >
                    <div style={{ rotate: `${((i * 37) % 9) - 4}deg` }}>
                      <Avatar id={p.avatar} size={crowd(players.length).size} bob />
                    </div>
                    <p className={`mt-2 max-w-full truncate rounded-xl border-[3px] border-edge bg-white px-3 font-display font-semibold shadow-pop-sm ${crowd(players.length).text}`}>{p.name}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
          )}
        </div>

        <div className="mt-8 flex shrink-0 items-center justify-center gap-3 font-display text-2xl font-semibold">
          <span className="rounded-full border-[3px] border-edge bg-white px-5 py-2 shadow-pop-sm">
            {t("reactHint")} <span className="ml-2 tracking-widest">{REACTIONS.slice(0, 4).join("")}</span>
          </span>
        </div>
      </div>
      </FitCanvas>

      {/* Join bubbles */}
      <div className="pointer-events-none fixed bottom-24 left-8 z-30 flex flex-col gap-3">
        <AnimatePresence>
          {arrivals.map((p) => (
            <motion.div
              key={p.id}
              initial={{ x: -120, opacity: 0, scale: 0.6 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: -60, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 18 }}
              className="flex items-center gap-3 rounded-full border-[3px] border-edge bg-mint py-1.5 pr-6 pl-1.5 shadow-pop"
            >
              <Avatar id={p.avatar} size={52} happy />
              <span className="font-display text-2xl font-bold">{t("joined", { name: p.name })}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Host controls from the TV: for when the host hasn't opened them on their phone yet. */}
      <Sheet
        open={controls}
        onClose={() => {
          setControls(false);
          setShowQr(false);
        }}
        title={t("controls")}
      >
        <p className="mb-4 flex items-start gap-2 rounded-xl border-2 border-edge bg-cherry px-3 py-2 text-sm font-bold text-white">
          <EyeOff className="mt-0.5 size-4 shrink-0" strokeWidth={2.75} /> {t("controlsCaution")}
        </p>
        {showQr ? (
          <div className="mb-4 flex flex-col items-center">
            <div className="qr-paper rounded-2xl border-[3px] border-edge p-3">
              <QRCodeSVG value={`${origin}/h/${token}`} size={200} fgColor="#231b16" />
            </div>
            <p className="mt-2 font-semibold text-ink-soft">{t("controlsScan")}</p>
          </div>
        ) : (
          <button type="button" className="btn mb-3 w-full" onClick={() => setShowQr(true)}>
            <Smartphone className="size-5" strokeWidth={2.5} /> {t("controlsQr")}
          </button>
        )}
        <div className="grid gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.open(`/h/${token}`, "_blank")}>
            <ExternalLink className="size-5" strokeWidth={2.5} /> {t("controlsOpen")}
          </button>
          <CopyButton text={`${origin}/h/${token}`} label={t("controlsCopy")} className="btn" />
        </div>
      </Sheet>

      {/* Browsers keep audio and full screen locked until someone clicks on this window. */}
      <AnimatePresence>{!started && <StartGate eventName={room.eventName} gameType={room.gameType} code={room.code} onStart={start} />}</AnimatePresence>
    </main>
  );
}

/**
 * The title card before the show: browsers need one click before sound and full
 * screen, so make that click feel like curtains going up, not a dimmed page.
 */
function StartGate({ eventName, gameType, code, onStart }: { eventName: string; gameType: string; code: string; onStart: () => void }) {
  const t = useTranslations("tv");
  const tg = useTranslations("games");
  const game = GAMES.find((g) => g.id === gameType) ?? GAMES[0];

  // Any key starts it too: handy with a remote or a wireless keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      onStart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart]);

  return (
    <motion.div
      role="dialog"
      aria-modal
      aria-labelledby="tv-start-title"
      onClick={onStart}
      exit={{ opacity: 0, scale: 1.06 }}
      transition={{ duration: 0.35, ease: "easeIn" }}
      className="paper fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-8 text-center"
    >
      <div aria-hidden className="pr-sunburst pointer-events-none absolute top-1/2 left-1/2 size-[180vmax] -translate-x-1/2 -translate-y-1/2 opacity-60" />
      <FloatingDoodles screen />

      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.6 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className={`relative flex size-56 items-center justify-center rounded-full border-[4px] border-edge shadow-pop-lg ${game.tile}`}
      >
        <Avatar id={game.avatar} size={180} tile={false} bob />
      </motion.div>

      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15, type: "spring", stiffness: 220, damping: 18 }} className="relative mt-8">
        <Sticker tilt={-4} className="text-2xl">
          {tg(`${game.id}.name`)}
        </Sticker>
        <h1 id="tv-start-title" className="mt-4 max-w-[18ch] font-display text-6xl leading-tight font-bold xl:text-8xl">
          {eventName}
        </h1>
        <p className="mt-4 inline-flex items-center gap-3 rounded-full border-[3px] border-edge bg-white px-5 py-2 font-display text-2xl font-bold shadow-pop-sm">
          <span className="text-base font-bold tracking-widest text-ink-soft uppercase">{t("roomCode")}</span> {code}
        </p>
      </motion.div>

      <motion.button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onStart();
        }}
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1, scale: [1, 1.05, 1] }}
        transition={{ y: { delay: 0.3 }, opacity: { delay: 0.3 }, scale: { duration: 1.6, repeat: Infinity, delay: 0.8 } }}
        className="btn btn-primary relative mt-10 h-24 px-14 text-4xl"
        autoFocus
      >
        <Play className="size-9 fill-current" strokeWidth={2.5} /> {t("start")}
      </motion.button>

      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="relative mt-6 flex items-center gap-4 text-xl font-bold text-ink-soft">
        <span className="flex items-center gap-2">
          <Volume2 className="size-6" strokeWidth={2.5} /> {t("startSound")}
        </span>
        <span aria-hidden>·</span>
        <span className="flex items-center gap-2">
          <Maximize className="size-6" strokeWidth={2.5} /> {t("startFull")}
        </span>
        <span aria-hidden>·</span>
        <span>{t("startKey")}</span>
      </motion.p>
    </motion.div>
  );
}

export default function TvPage() {
  return (
    <Suspense fallback={<Loading size="lg" />}>
      <TvScreen />
    </Suspense>
  );
}
