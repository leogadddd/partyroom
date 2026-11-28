"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CopyPlus, Crown, Hourglass, MoreHorizontal, Pencil, Settings2, Shuffle, Trash2, Tv, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { DrawAnimation } from "@/components/DrawAnimation";
import { Spinner } from "@/components/PartyLoader";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { SaveHostLinkSheet } from "@/components/SaveHostLink";
import { WishlistProgress } from "@/components/santa/Dashboard";
import { AddPersonSheet, ManualActions, PlayerQrSheet, RuleSheet, RulesSection, SettingsSheet, SettingsSummary } from "@/components/santa/HostSetup";
import { CopyButton, Doodle, Phone, ProgressDots, Sheet, Sticker, TopBar, useToast } from "@/components/ui";
import { api } from "@/lib/client/api";
import { drawIssues } from "@/lib/draw";
import { useRoomLive } from "@/lib/client/live";
import { forgetSeat, saveSeat } from "@/lib/client/seats";
import type { HostPlayer, HostView } from "@/lib/types";

function HostDashboard() {
  const { token } = useParams<{ token: string }>();
  const t = useTranslations("host");
  const tc = useTranslations("common");
  const te = useTranslations("errors");
  const toast = useToast();
  const [view, setView] = useState<HostView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tv, setTv] = useState(false);
  const [menu, setMenu] = useState<HostPlayer | null>(null);
  const [sheet, setSheet] = useState<null | "settings" | "add" | "rule">(null);
  const [qr, setQr] = useState<HostPlayer | null>(null);
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [drawing, setDrawing] = useState<null | { players: HostPlayer[]; confirmed: boolean }>(null);
  const td = useTranslations("draw");
  const tdash = useTranslations("dashboard");
  const router = useRouter();
  const [copying, setCopying] = useState(false);
  const [newRoom, setNewRoom] = useState<string | null>(null);
  const ts = useTranslations("setup");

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
  useRoomLive(view?.room.id, load);

  if (error === "room_ended") return <RoomEnded />;
  if (error === "host_not_found" || error === "not_found") return <RoomEnded kind="missing" />;
  if (!view) {
    if (error)
      return (
        <Phone>
          <TopBar />
          <p className="mt-10 rounded-2xl border-[3px] border-ink bg-cherry p-4 font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>
          <button className="btn mt-4 w-full" onClick={load}>
            {tc("tryAgain")}
          </button>
        </Phone>
      );
    return <Loading />;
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
    setNewRoom(c.hostToken);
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
  const setSent = async (p: HostPlayer, linkSent: boolean) => {
    setView({ ...view, players: players.map((x) => (x.id === p.id ? { ...x, linkSent } : x)) });
    await api(`/api/h/${token}/players/${p.id}`, { method: "PATCH", body: { linkSent } });
  };

  if (tv) return <TvMode view={view} joinUrl={joinUrl} onExit={() => setTv(false)} />;

  return (
    <Phone size="lg" className="pr-enter">
      {toast.node}
      {drawing && (
        <DrawAnimation
          players={drawing.players}
          confirmed={drawing.confirmed}
          onDone={() => {
            setDrawing(null);
            load();
          }}
        />
      )}
      <TopBar
        right={
          <>
            <button className="icon-btn size-10 sm:size-12" aria-label={t("tvMode")} title={t("tvMode")} onClick={() => setTv(true)}>
              <Tv className="size-5" strokeWidth={2.5} />
            </button>
            <button className="icon-btn size-10 sm:size-12" aria-label={t("settings")} title={t("settings")} onClick={() => setSheet("settings")}>
              <Settings2 className="size-5" strokeWidth={2.5} />
            </button>
          </>
        }
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className={`chip ${lobby ? "bg-mint" : "bg-lilac"}`}>
              <span className={`size-2.5 rounded-full ${lobby ? "animate-pulse bg-leaf" : "bg-ink"}`} />
              {lobby ? t("lobbyOpen") : t("namesDrawn")}
            </span>
            <span className="chip">
              <Hourglass className="size-3.5" /> {tc("roomEnds", { date: new Date(room.expiresAt) })}
            </span>
          </div>
          <h1 className="font-display text-4xl leading-tight font-bold break-words">{room.eventName}</h1>

          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)]">
            {lobby ? (
              <section className="card relative flex items-center gap-4 bg-sky p-4">
                <Sticker className="absolute -top-3 -left-2" tilt={-6}>
                  {t("joinHere")}
                </Sticker>
                <div className="shrink-0 rounded-2xl border-[3px] border-ink qr-paper p-2">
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
              </section>
            )}

            <section className="card space-y-3 bg-butter p-4">
              <div>
                <p className="font-display text-lg font-semibold">{t("hostLinkTitle")}</p>
                <p className="text-sm font-semibold text-ink-soft">{t("hostLinkHint")}</p>
                <CopyButton text={hostLink} className="btn btn-sm btn-dark mt-2" />
              </div>
              {me && me.linkToken && (
                <div className="flex items-center gap-3 border-t-2 border-dashed border-ink/25 pt-3">
                  <Avatar id={me.avatar} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold">{t("yourPlayerLink")}</p>
                    <p className="truncate text-sm font-semibold text-ink-soft">{t("yourPlayerLinkHint")}</p>
                  </div>
                  <Link href={`/p/${me.linkToken}`} className="btn btn-sm btn-primary">
                    {t("open")}
                  </Link>
                </div>
              )}
            </section>
          </div>

          <div className="mt-4">
            <WishlistProgress players={players} settings={room.settings} />
          </div>
          <div className="mt-4">
            <SettingsSummary settings={room.settings} onEdit={() => setSheet("settings")} />
          </div>

          <p className="mt-6 hidden rounded-2xl border-2 border-dashed border-ink/40 p-3 text-sm font-semibold text-ink-soft lg:block">{t("nextUp")}</p>
        </div>

        <div>
          <div className="mt-8 mb-3 flex items-center justify-between lg:mt-0">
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
                          <span className="inline-flex items-center gap-1 rounded-md border-2 border-ink bg-sun px-1.5">
                            <Crown className="size-3" /> {tc("host")}
                          </span>
                        )}
                        <span className={`rounded-md border-2 border-ink px-1.5 ${p.isManual ? "bg-peach" : "bg-sky"}`}>{p.isManual ? tc("addedByHost") : tc("joined")}</span>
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

          <RulesSection token={token} players={players} rules={rules} lobby={lobby} onAddRule={() => setSheet("rule")} onChanged={load} />

          <p className="mt-8 rounded-2xl border-2 border-dashed border-ink/40 p-3 text-sm font-semibold text-ink-soft lg:hidden">{t("nextUp")}</p>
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
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-cream/95 px-4 py-3">
          <div className="mx-auto flex max-w-md items-center gap-3 md:max-w-3xl lg:max-w-6xl">
            <p className="hidden flex-1 font-semibold sm:block">{canDraw ? td("readyHint", { count: players.length }) : td("fixHint")}</p>
            <button className="btn btn-primary h-14 flex-1 text-xl sm:flex-none sm:px-8" disabled={!canDraw} onClick={() => setConfirmDraw(true)}>
              <Shuffle className="size-6" strokeWidth={2.75} /> {td("button")}
            </button>
          </div>
        </div>
      )}

      <SaveHostLinkSheet
        key={newRoom ?? "none"}
        hostToken={newRoom}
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

      <PlayerMenu
        key={menu?.id ?? "none"}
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
          {!lobby && <p className="rounded-2xl border-2 border-dashed border-ink/40 p-3 text-sm font-semibold">{tdraw("finalNote")}</p>}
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

function TvMode({ view, joinUrl, onExit }: { view: HostView; joinUrl: string; onExit: () => void }) {
  const t = useTranslations("host");
  const { room, players } = view;
  return (
    <main className="relative flex min-h-dvh flex-col p-8 lg:p-12">
      <button className="icon-btn absolute top-6 right-6 z-10" onClick={onExit} aria-label={t("exitTv")}>
        <X className="size-5" strokeWidth={2.75} />
      </button>
      <div className="flex flex-wrap items-end gap-4 pr-16">
        <h1 className="font-display text-5xl font-bold lg:text-7xl">{room.eventName}</h1>
        <Sticker tilt={-5} className="mb-3 text-2xl">
          {t("secret")}
        </Sticker>
      </div>
      <div className="mt-8 grid flex-1 gap-10 lg:grid-cols-[auto_1fr]">
        <section className="card flex flex-col items-center justify-center bg-sky p-8 lg:p-10">
          {room.status === "lobby" ? (
            <>
              <div className="rounded-3xl border-[4px] border-ink qr-paper p-5">
                <QRCodeSVG value={joinUrl} size={320} fgColor="#231b16" />
              </div>
              <p className="mt-6 text-2xl font-bold text-ink-soft">{t("tvScan", { site: new URL(joinUrl).host })}</p>
              <p className="font-display text-7xl font-bold tracking-wider lg:text-8xl">{room.code}</p>
            </>
          ) : (
            <div className="text-center">
              <Doodle kind="star" color="#ffd43b" className="mx-auto size-24" />
              <p className="font-display text-7xl font-bold">{t("namesDrawn")}</p>
            </div>
          )}
        </section>
        <section>
          <p className="mb-5 font-display text-3xl font-semibold">
            {t("tvCount", { count: players.length })} <span className="font-hand text-ink-soft">{t("andCounting")}</span>
          </p>
          <div className="grid grid-cols-3 gap-5 xl:grid-cols-4">
            <AnimatePresence>
              {players.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.3, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 16 }}
                  className="flex flex-col items-center"
                >
                  <Avatar id={p.avatar} size={120} />
                  <p className="mt-2 max-w-full truncate font-display text-2xl font-semibold">{p.name}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function HostPage() {
  return (
    <Suspense fallback={<Loading />}>
      <HostDashboard />
    </Suspense>
  );
}
