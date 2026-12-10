"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CopyPlus, Crown, Gift, LockKeyhole, Hourglass, MoreHorizontal, Pencil, RotateCcw, Settings2, Shuffle, Trash2, Tv, UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { DrawAnimation } from "@/components/DrawAnimation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SoundToggle } from "@/components/SoundToggle";
import { TutorialButton } from "@/components/Tutorial";
import { ToolPanel } from "@/components/tools/ToolPanel";
import { isToolId, type ToolId, type ToolPlay } from "@/lib/tools";
import { ReactionFloats, useReactionFloats } from "@/components/Reactions";
import { Spinner } from "@/components/PartyLoader";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { SaveHostLinkSheet } from "@/components/SaveHostLink";
import { WishlistProgress } from "@/components/santa/Dashboard";
import { AddPersonSheet, ManualActions, PlayerQrSheet, RuleSheet, RulesSection, SettingsSheet, SettingsSummary } from "@/components/santa/HostSetup";
import { CopyButton, Doodle, Phone, ProgressDots, Sheet, Sticker, TopBar, useToast } from "@/components/ui";
import { api } from "@/lib/client/api";
import { drawIssues } from "@/lib/draw";
import { useRoomLive } from "@/lib/client/live";
import { useJoinSound } from "@/lib/client/sound";
import { forgetSeat, saveSeat } from "@/lib/client/seats";
import type { HostPlayer, HostView } from "@/lib/types";

type ScreenLike = { availLeft: number; availTop: number; availWidth: number; availHeight: number };

function HostDashboard() {
  const { token } = useParams<{ token: string }>();
  const t = useTranslations("host");
  const tc = useTranslations("common");
  const te = useTranslations("errors");
  const toast = useToast();
  const [view, setView] = useState<HostView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState<HostPlayer | null>(null);
  const [sheet, setSheet] = useState<null | "settings" | "add" | "rule">(null);
  const [qr, setQr] = useState<HostPlayer | null>(null);
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [tab, setTab] = useState<"invite" | "people" | "setup">("invite");
  const [drawing, setDrawing] = useState<null | { players: HostPlayer[]; confirmed: boolean }>(null);
  const td = useTranslations("draw");
  const tdash = useTranslations("dashboard");
  const router = useRouter();
  const [copying, setCopying] = useState(false);
  const [newRoom, setNewRoom] = useState<{ hostToken: string; code: string } | null>(null);
  const ts = useTranslations("setup");
  const ttv = useTranslations("tv");
  const tready = useTranslations("ready");

  const load = useCallback(async () => {
    const res = await api<HostView>(`/api/h/${token}`);
    if (res.ok) {
      setView(res.data);
      setError(null);
      const r = res.data.room;
      saveSeat({ kind: "host", token, code: r.code, eventName: r.eventName, expiresAt: r.expiresAt });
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
  useRoomLive(view?.room.id, load, reactions.receive);
  useJoinSound(view?.players.length);

  if (error === "room_ended") return <RoomEnded />;
  if (error === "host_not_found" || error === "not_found") return <RoomEnded kind="missing" />;
  if (!view) {
    if (error)
      return (
        <Phone size="lg">
          <TopBar />
          <p className="mt-10 rounded-2xl border-[3px] border-edge bg-cherry p-4 font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>
          <button className="btn mt-4 w-full" onClick={load}>
            {tc("tryAgain")}
          </button>
        </Phone>
      );
    return <Loading size="lg" />;
  }

  const { room, players, rules } = view;
  const origin = window.location.origin;
  const joinUrl = `${origin}/j/${room.code}`;
  const hostLink = `${origin}/h/${token}`;
  const me = players.find((p) => p.isHost);
  const lobby = room.status === "lobby";
  const playerLink = (p: HostPlayer) => (p.linkToken ? `${origin}/p/${p.linkToken}` : "");
  const canDraw = lobby && drawIssues(players, rules).length === 0;
  async function copySettings() {
    setCopying(true);
    const res = await api<{ code: string; hostToken: string; playerToken: string | null; expiresAt: string }>(`/api/h/${token}/copy`, { method: "POST" });
    setCopying(false);
    if (!res.ok) return toast.show(te.has(res.error) ? te(res.error) : te("generic"));
    const c = res.data;
    const me = players.find((p) => p.isHost);
    saveSeat({ kind: "host", token: c.hostToken, code: c.code, eventName: room.eventName, expiresAt: c.expiresAt });
    if (c.playerToken && me) saveSeat({ kind: "player", token: c.playerToken, code: c.code, eventName: room.eventName, name: me.name, avatar: me.avatar, expiresAt: c.expiresAt });
    setNewRoom({ hostToken: c.hostToken, code: c.code });
  }
  async function draw() {
    setConfirmDraw(false);
    // Start the show straight away; only celebrate once the server confirms.
    setDrawing({ players, confirmed: false });
    const res = await api(`/api/h/${token}/draw`, { method: "POST" });
    if (res.ok) setDrawing({ players, confirmed: true });
    else {
      setDrawing(null);
      toast.show(te.has(res.error) ? te(res.error) : te("generic"));
      load();
    }
  }
  async function resetDraw() {
    setResetting(true);
    const res = await api(`/api/h/${token}/draw`, { method: "DELETE" });
    setResetting(false);
    setConfirmReset(false);
    if (res.ok) toast.show(td("resetDone"));
    else toast.show(te.has(res.error) ? te(res.error) : te("generic"));
    load();
  }
  /**
   * TV goes in its own window so this dashboard stays usable. Where the browser
   * can see a second screen (Window Management API), move it there.
   */
  function openTv() {
    const w = window.open(`/h/${token}/tv`, `partyroom-tv-${room.code}`, "popup,width=1280,height=720");
    if (!w) {
      toast.show(ttv("blocked"));
      setTimeout(() => router.push(`/h/${token}/tv`), 1200);
      return;
    }
    const wm = window as Window & { getScreenDetails?: () => Promise<{ screens: ScreenLike[]; currentScreen: ScreenLike }> };
    if (!wm.getScreenDetails) return toast.show(ttv("opened"));
    wm.getScreenDetails()
      .then(({ screens, currentScreen }) => {
        const other = screens.find((s) => s !== currentScreen && s.availLeft !== currentScreen.availLeft);
        if (!other) return toast.show(ttv("opened"));
        w.moveTo(other.availLeft, other.availTop);
        w.resizeTo(other.availWidth, other.availHeight);
        toast.show(ttv("openedScreen"));
      })
      .catch(() => toast.show(ttv("opened")));
  }

  // Coin, dice, picker, wheel: a simpler room with no Santa setup.
  if (isToolId(room.gameType))
    return (
      <ToolHost
        tool={room.gameType}
        view={view}
        token={token}
        joinUrl={joinUrl}
        onTv={openTv}
        onPlayed={(play) => setView({ ...view, room: { ...room, settings: { ...room.settings, play } } })}
        toast={toast.node}
        floats={<ReactionFloats floats={reactions.floats} />}
      />
    );

  const setSent = async (p: HostPlayer, linkSent: boolean) => {
    setView({ ...view, players: players.map((x) => (x.id === p.id ? { ...x, linkSent } : x)) });
    await api(`/api/h/${token}/players/${p.id}`, { method: "PATCH", body: { linkSent } });
  };

  return (
    <Phone size="lg" fit className="pr-enter">
      {toast.node}
      <ReactionFloats floats={reactions.floats} />
      {drawing && (
        <DrawAnimation
          players={drawing.players}
          confirmed={drawing.confirmed}
          finale={
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
              <h2 className="font-display text-5xl font-bold">{td("done")}</h2>
              <div className="mt-2">
                <Sticker tilt={-4} color="bg-lilac">
                  {td("doneSticker")}
                </Sticker>
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {me?.linkToken && (
                  <Link href={`/p/${me.linkToken}?gift=1`} className="btn btn-primary" autoFocus>
                    <Gift className="size-5" strokeWidth={2.5} /> {td("openMine")}
                  </Link>
                )}
                <button
                  className={`btn ${me?.linkToken ? "" : "btn-primary"}`}
                  onClick={() => {
                    setDrawing(null);
                    load();
                  }}
                >
                  {td("back")}
                </button>
              </div>
            </motion.div>
          }
        />
      )}
      <TopBar
        toggles={false}
        right={
          <>
            <TutorialButton game="santa" />
            <button className="icon-btn size-10 sm:size-12" aria-label={t("tvMode")} title={t("tvMode")} onClick={openTv}>
              <Tv className="size-5" strokeWidth={2.5} />
            </button>
            <button className="icon-btn size-10 sm:size-12" aria-label={t("settings")} title={t("settings")} onClick={() => setSheet("settings")}>
              <Settings2 className="size-5" strokeWidth={2.5} />
            </button>
          </>
        }
      />

      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="min-w-0 font-display text-3xl leading-tight font-bold break-words lg:text-4xl">{room.eventName}</h1>
        <span className={`chip ${lobby ? "bg-mint" : "bg-lilac"}`}>
          <span className={`size-2.5 rounded-full ${lobby ? "animate-pulse bg-leaf" : "bg-ink"}`} />
          {lobby ? t("lobbyOpen") : t("namesDrawn")}
        </span>
        <span className="chip hidden sm:inline-flex">
          <Hourglass className="size-3.5" /> {tc("roomEnds", { date: new Date(room.expiresAt) })}
        </span>
      </div>

      {/* Phones: one part at a time, so the page never scrolls. Desktops show everything. */}
      <div className="mb-3 flex shrink-0 gap-1 rounded-2xl border-[3px] border-edge bg-white p-1 lg:hidden" role="tablist">
        {(["invite", "people", "setup"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`h-10 flex-1 rounded-xl font-display font-semibold whitespace-nowrap ${tab === k ? "bg-ink text-cream" : ""}`}
          >
            {k === "people" ? `${tdash(`tab.${k}`)} · ${players.length}` : tdash(`tab.${k}`)}
          </button>
        ))}
      </div>

      <div className={`flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-10 ${lobby ? "pb-20" : ""}`}>
        <div className={`${tab === "people" ? "hidden lg:block" : ""} -mx-3 min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-2 lg:pr-5`}>
          <div className={`${tab === "invite" ? "grid" : "hidden lg:grid"} grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)]`}>
            {lobby ? (
              <section className="card relative flex items-center gap-4 bg-sky p-4">
                <Sticker className="absolute -top-3 -left-2" tilt={-6}>
                  {t("joinHere")}
                </Sticker>
                <div className="shrink-0 rounded-2xl border-[3px] border-edge qr-paper p-2">
                  <QRCodeSVG value={joinUrl} size={104} fgColor="#231b16" />
                </div>
                <div className="min-w-0">
                  <p className="label">{t("roomCode")}</p>
                  <p className="font-display text-3xl font-bold tracking-wide whitespace-nowrap sm:text-4xl md:text-3xl xl:text-4xl">{room.code}</p>
                  <p className="truncate text-sm font-bold text-ink-soft">{new URL(origin).host}</p>
                </div>
              </section>
            ) : (
              <section className="card relative overflow-hidden bg-lilac p-5">
                <Doodle kind="star" color="#ffd43b" className="absolute -top-1 right-3 size-12 rotate-12" />
                <p className="font-display text-3xl font-bold">{td("done")}</p>
                <p className="mt-1 font-semibold">{td("drawnBody")}</p>
                <button className="btn btn-sm mt-3" disabled={copying} onClick={copySettings}>
                  {copying ? <Spinner className="size-4" /> : <CopyPlus className="size-4" />} {copying ? tdash("copying") : tdash("copy")}
                </button>
                <p className="mt-1 text-sm font-semibold text-ink-soft">{tdash("copyHint")}</p>
                <button className="btn btn-sm mt-3" onClick={() => setConfirmReset(true)}>
                  <RotateCcw className="size-4" strokeWidth={2.75} /> {td("reset")}
                </button>
              </section>
            )}

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border-[3px] border-edge bg-butter px-4 py-3 shadow-pop-sm">
              <LockKeyhole className="size-5 shrink-0" strokeWidth={2.5} />
              <p className="min-w-40 flex-1 text-sm font-bold">{tready("banner")}</p>
              <CopyButton text={hostLink} className="btn btn-sm btn-dark shrink-0" />
            </div>
            {me && me.linkToken && (
              <section className="card p-3">
                <div className="flex items-center gap-3">
                  <Avatar id={me.avatar} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold">{t("yourPlayerLink")}</p>
                    <p className="truncate text-sm font-semibold text-ink-soft">{t("yourPlayerLinkHint")}</p>
                  </div>
                  <Link href={`/p/${me.linkToken}`} className="btn btn-sm btn-primary">
                    {t("open")}
                  </Link>
                </div>
              </section>
            )}
            <p className="rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-semibold text-ink-soft">{t("nextUp")}</p>
          </div>

          <div className={`${tab === "setup" ? "" : "hidden lg:block"} space-y-4 lg:mt-4`}>
            <WishlistProgress players={players} settings={room.settings} />
            <SettingsSummary settings={room.settings} onEdit={() => setSheet("settings")} />
            <RulesSection token={token} players={players} rules={rules} lobby={lobby} onAddRule={() => setSheet("rule")} onChanged={load} />
          </div>
        </div>

        <div className={`${tab === "people" ? "" : "hidden lg:block"} -mx-3 min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-2`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">
              {t("players")} <span className="text-ink-soft">{players.length}</span>
            </h2>
            <div className="flex items-center gap-2">
              <span className="chip hidden bg-mint sm:inline-flex">
                <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {tc("live", { count: players.length })}
              </span>
              {lobby && (
                <button className="btn btn-sm" onClick={() => setSheet("add")}>
                  <UserPlus className="size-4" strokeWidth={2.75} /> {ts("addPerson")}
                </button>
              )}
            </div>
          </div>
          {players.length === 0 && <p className="font-semibold text-ink-soft">{t("noPlayers")}</p>}
          <ul className="grid gap-3 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {players.map((p) => (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: -12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40 }}
                  className="card min-w-0 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar id={p.avatar} size={52} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg leading-tight font-semibold">{p.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                        {p.isHost && (
                          <span className="inline-flex items-center gap-1 rounded-md border-2 border-edge bg-sun px-1.5">
                            <Crown className="size-3" /> {tc("host")}
                          </span>
                        )}
                        <span className={`rounded-md border-2 border-edge px-1.5 ${p.isManual ? "bg-peach" : "bg-sky"}`}>{p.isManual ? tc("addedByHost") : tc("joined")}</span>
                        <ProgressDots value={p.wishlistCount} />
                      </div>
                    </div>
                    <button className="icon-btn size-10" aria-label={t("more", { name: p.name })} onClick={() => setMenu(p)}>
                      <MoreHorizontal className="size-5" strokeWidth={2.75} />
                    </button>
                  </div>
                  {p.isManual && p.linkToken && (
                    <ManualActions
                      player={p}
                      eventName={room.eventName}
                      link={playerLink(p)}
                      onQr={() => setQr(p)}
                      onSent={(v) => setSent(p, v)}
                      onToast={toast.show}
                      printHref={`/h/${token}/print/${p.id}`}
                    />
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

        </div>
      </div>

      <SettingsSheet
        key={`settings-${sheet === "settings"}`}
        open={sheet === "settings"}
        onClose={() => setSheet(null)}
        token={token}
        view={view}
        onSaved={(v) => {
          setView(v);
          setSheet(null);
          toast.show(ts("saved"));
        }}
      />
      <AddPersonSheet
        key={`add-${sheet === "add"}`}
        open={sheet === "add"}
        onClose={() => setSheet(null)}
        token={token}
        players={players}
        onAdded={(name) => {
          setSheet(null);
          toast.show(ts("added", { name }));
          load();
        }}
      />
      <RuleSheet
        key={`rule-${sheet === "rule"}`}
        open={sheet === "rule"}
        onClose={() => setSheet(null)}
        token={token}
        players={players}
        onAdded={() => {
          setSheet(null);
          load();
        }}
      />
      <PlayerQrSheet player={qr} link={qr ? playerLink(qr) : ""} onClose={() => setQr(null)} />

      {lobby && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-edge bg-cream/95 px-4 py-3">
          <div className="mx-auto flex max-w-md items-center gap-3 md:max-w-3xl lg:max-w-6xl">
            <p className="hidden flex-1 font-semibold sm:block">{canDraw ? td("readyHint", { count: players.length }) : td("fixHint")}</p>
            <button className="btn btn-primary h-14 flex-1 text-xl sm:flex-none sm:px-8" disabled={!canDraw} onClick={() => setConfirmDraw(true)}>
              <Shuffle className="size-6" strokeWidth={2.75} /> {td("button")}
            </button>
          </div>
        </div>
      )}

      <SaveHostLinkSheet
        key={`new-room-${newRoom?.hostToken ?? "none"}`}
        hostToken={newRoom?.hostToken ?? null}
        code={newRoom?.code}
        title={tdash("newRoomTitle")}
        intro={tdash("newRoomBody")}
        onOpen={(h) => {
          setNewRoom(null);
          setView(null);
          router.push(`/h/${h}`);
        }}
      />

      <Sheet open={confirmDraw} onClose={() => setConfirmDraw(false)} title={td("confirmTitle")}>
        <p className="text-lg font-semibold">{td("confirmBody")}</p>
        <div className="my-4 flex flex-wrap -space-x-3">
          {players.slice(0, 10).map((p) => (
            <Avatar key={p.id} id={p.avatar} size={44} alive={false} />
          ))}
        </div>
        <ul className="mb-5 space-y-1 font-semibold text-ink-soft">
          <li>• {td("confirmPlayers", { players: players.length, rules: rules.length })}</li>
          <li>• {td("confirmEditable")}</li>
          <li>• {td("confirmSecret")}</li>
        </ul>
        <div className="flex gap-3">
          <button className="btn flex-1" onClick={() => setConfirmDraw(false)}>
            {td("notYet")}
          </button>
          <button className="btn btn-primary flex-1" onClick={draw}>
            <Shuffle className="size-5" strokeWidth={2.75} /> {td("go")}
          </button>
        </div>
      </Sheet>

      <Sheet open={confirmReset} onClose={() => !resetting && setConfirmReset(false)} title={td("resetTitle")}>
        <p className="text-lg font-semibold">{td("resetBody")}</p>
        <ul className="my-4 space-y-1 font-semibold text-ink-soft">
          <li>• {td("resetNewPairs")}</li>
          <li>• {td("resetKeeps")}</li>
        </ul>
        <div className="flex gap-3">
          <button className="btn flex-1" disabled={resetting} onClick={() => setConfirmReset(false)}>
            {td("notYet")}
          </button>
          <button className="btn btn-primary flex-1" disabled={resetting} onClick={resetDraw}>
            {resetting ? <Spinner className="size-5" /> : <RotateCcw className="size-5" strokeWidth={2.75} />} {resetting ? td("resetting") : td("resetGo")}
          </button>
        </div>
      </Sheet>

      <PlayerMenu
        key={`menu-${menu?.id ?? "none"}`}
        player={menu}
        lobby={lobby}
        origin={origin}
        onClose={() => setMenu(null)}
        onRename={async (p, name) => {
          const res = await api(`/api/h/${token}/players/${p.id}`, { method: "PATCH", body: { name } });
          if (!res.ok) return te.has(res.error) ? te(res.error) : te("generic");
          setMenu(null);
          toast.show(t("renamed", { name: name.trim() }));
          load();
          return null;
        }}
        onRemove={async (p) => {
          if (!window.confirm(t("removeConfirm", { name: p.name }))) return;
          const res = await api(`/api/h/${token}/players/${p.id}`, { method: "DELETE" });
          setMenu(null);
          if (res.ok) toast.show(t("removed", { name: p.name }));
          load();
        }}
      />
    </Phone>
  );
}

function PlayerMenu({
  player,
  lobby,
  origin,
  onClose,
  onRename,
  onRemove,
}: {
  player: HostPlayer | null;
  lobby: boolean;
  origin: string;
  onClose: () => void;
  onRename: (p: HostPlayer, name: string) => Promise<string | null>;
  onRemove: (p: HostPlayer) => void;
}) {
  const t = useTranslations("host");
  const tdraw = useTranslations("draw");
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(player?.name ?? "");
  const [err, setErr] = useState<string | null>(null);

  return (
    <Sheet open={!!player} onClose={onClose} title={player?.name}>
      {player && (
        <div className="space-y-3">
          {player.linkToken && <CopyButton text={`${origin}/p/${player.linkToken}`} label={t("copyTheirLink")} className="btn w-full" />}
          <p className="px-1 text-sm font-semibold text-ink-soft">{t("reshareNote")}</p>
          {!lobby && <p className="rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-semibold">{tdraw("finalNote")}</p>}
          {lobby &&
            (renaming ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setErr(await onRename(player, name));
                }}
              >
                <input className="input" value={name} maxLength={20} autoFocus onChange={(e) => setName(e.target.value)} aria-label={t("rename")} />
                {err && <p className="mt-1 text-sm font-bold text-cherry">{err}</p>}
                <button className="btn btn-primary mt-3 w-full" disabled={!name.trim()}>
                  {t("renameSave")}
                </button>
              </form>
            ) : (
              <>
                <button className="btn w-full" onClick={() => setRenaming(true)}>
                  <Pencil className="size-4" /> {t("rename")}
                </button>
                <button className="btn w-full text-cherry" onClick={() => onRemove(player)}>
                  <Trash2 className="size-4" /> {t("remove")}
                </button>
              </>
            ))}
        </div>
      )}
    </Sheet>
  );
}

function ToolHost({
  tool,
  view,
  token,
  joinUrl,
  onTv,
  onPlayed,
  toast,
  floats,
}: {
  tool: ToolId;
  view: HostView;
  token: string;
  joinUrl: string;
  onTv: () => void;
  onPlayed: (p: ToolPlay) => void;
  toast: React.ReactNode;
  floats: React.ReactNode;
}) {
  const t = useTranslations("host");
  const tt = useTranslations("tools");
  const tl = useTranslations("lobby");
  const { room, players } = view;
  const me = players.find((p) => p.isHost);
  const [sheet, setSheet] = useState<null | "invite" | "settings">(null);
  const origin = new URL(joinUrl).origin;
  const btn = "icon-btn size-10 sm:size-12";
  return (
    <>
      {toast}
      {floats}
      <ToolPanel
        tool={tool}
        play={room.settings.play ?? null}
        players={players}
        playUrl={`/api/h/${token}/play`}
        onPlayed={onPlayed}
        top={
          <TopBar
            title={room.eventName}
            toggles={false}
            right={
              <>
                <TutorialButton game={tool} />
                <button className={btn} aria-label={tt("invite")} title={tt("invite")} onClick={() => setSheet("invite")}>
                  <UserPlus className="size-5" strokeWidth={2.5} />
                </button>
                <button className={btn} aria-label={t("tvMode")} title={t("tvMode")} onClick={onTv}>
                  <Tv className="size-5" strokeWidth={2.5} />
                </button>
                <button className={btn} aria-label={t("settings")} title={t("settings")} onClick={() => setSheet("settings")}>
                  <Settings2 className="size-5" strokeWidth={2.5} />
                </button>
              </>
            }
          />
        }
        bottom={
          <button type="button" onClick={() => setSheet("invite")} className="mb-3 flex shrink-0 items-center gap-2 text-left">
            <span className="flex min-w-0 flex-1 items-center -space-x-2">
              {players.slice(0, 8).map((p) => (
                <Avatar key={p.id} id={p.avatar} size={38} className="shrink-0" />
              ))}
              {players.length === 0 && <span className="font-semibold text-ink-soft">{t("noPlayers")}</span>}
            </span>
            <span className="chip shrink-0 bg-mint">
              <span className="size-2.5 animate-pulse rounded-full bg-leaf" /> {tt("here", { count: players.length })}
            </span>
          </button>
        }
      />

      <Sheet open={sheet === "invite"} onClose={() => setSheet(null)} title={tt("inviteTitle")}>
        <div className="flex flex-col items-center text-center">
          <div className="qr-paper rounded-2xl border-[3px] border-edge p-3">
            <QRCodeSVG value={joinUrl} size={200} fgColor="#231b16" />
          </div>
          <p className="label mt-4">{t("roomCode")}</p>
          <p className="font-display text-5xl font-bold tracking-wide">{room.code}</p>
          <p className="text-sm font-bold text-ink-soft">{new URL(joinUrl).host}</p>
          <CopyButton text={joinUrl} className="btn btn-sm mt-4" />
        </div>
        {players.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {players.map((p) => (
              <span key={p.id} className="chip gap-2 py-1 pr-3 pl-1">
                <Avatar id={p.avatar} size={30} alive={false} />
                <span className="font-bold">{p.name}</span>
              </span>
            ))}
          </div>
        )}
      </Sheet>

      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title={t("settings")}>
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl border-[3px] border-edge bg-white px-4 py-3">
            <span className="flex-1 font-display text-lg font-semibold">{tl("sound")}</span>
            <SoundToggle className="size-10" />
          </div>
          <div className="flex items-center gap-3 rounded-2xl border-[3px] border-edge bg-white px-4 py-3">
            <span className="flex-1 font-display text-lg font-semibold">{tl("theme")}</span>
            <ThemeToggle className="size-10" />
          </div>
          <div className="rounded-2xl border-[3px] border-edge bg-butter p-3">
            <p className="font-display text-lg font-semibold">{t("hostLinkTitle")}</p>
            <p className="text-sm font-semibold text-ink-soft">{t("hostLinkHint")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <CopyButton text={`${origin}/h/${token}`} className="btn btn-sm btn-dark" />
              {me?.linkToken && (
                <Link href={`/p/${me.linkToken}`} className="btn btn-sm">
                  {t("yourPlayerLink")}
                </Link>
              )}
            </div>
          </div>
        </div>
      </Sheet>
    </>
  );
}

export default function HostPage() {
  return (
    <Suspense fallback={<Loading size="lg" />}>
      <HostDashboard />
    </Suspense>
  );
}
