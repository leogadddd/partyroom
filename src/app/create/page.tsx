"use client";

import { AlertTriangle, Check, Gift } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Spinner } from "@/components/PartyLoader";
import { Loading } from "@/components/RoomEnded";
import { CopyButton, Doodle, FloatingDoodles, Phone, Sheet, Sticker, Toggle, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
import { saveSeat } from "@/lib/client/seats";
import { GAMES } from "@/lib/games";

type Created = {
  code: string;
  hostToken: string;
  playerToken: string | null;
  expiresAt: string;
};

function CreateRoom() {
  const t = useTranslations("create");
  const tg = useTranslations("games");
  const te = useTranslations("errors");
  const router = useRouter();
  const params = useSearchParams();
  const [game, setGame] = useState<string>(params.get("game") ?? "santa");
  const [eventName, setEventName] = useState(t("eventNameDefault"));
  const [hostPlays, setHostPlays] = useState(true);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [saved, setSaved] = useState(false);

  const hostLink = created ? `${window.location.origin}/h/${created.hostToken}` : "";
  const canSubmit = eventName.trim() && (!hostPlays || (name.trim() && avatar));

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await api<Created>("/api/rooms", {
      method: "POST",
      body: { game, eventName, hostPlays, hostName: name, hostAvatar: avatar },
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    const c = res.data;
    const { expiresAt } = c;
    saveSeat({
      kind: "host",
      token: c.hostToken,
      code: c.code,
      eventName: eventName.trim(),
      expiresAt,
    });
    if (c.playerToken)
      saveSeat({
        kind: "player",
        token: c.playerToken,
        code: c.code,
        eventName: eventName.trim(),
        name: name.trim(),
        avatar: avatar ?? undefined,
        expiresAt,
      });
    setCreated(c);
  }

  return (
    <Phone size="md" className="relative">
      <FloatingDoodles />
      <TopBar back="/" title={t("title")} />

      <h2 className="mt-2 mb-3 font-display text-2xl font-semibold">{t("pickGame")}</h2>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pt-3 pb-4 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
        {GAMES.map((g) => {
          const selected = game === g.id;
          return (
            <button
              key={g.id}
              disabled={!g.live}
              onClick={() => setGame(g.id)}
              aria-pressed={selected}
              className={`tile relative w-32 shrink-0 snap-start p-2.5 text-left md:w-auto ${g.tile} ${g.live ? "lift" : ""} disabled:opacity-50 ${selected ? "ring-4 ring-orange ring-offset-2 ring-offset-cream" : ""}`}
            >
              {selected && (
                <span className="absolute -top-2.5 -right-2.5 flex size-7 items-center justify-center rounded-full border-[3px] border-ink bg-orange text-white">
                  <Check className="size-4" strokeWidth={4} />
                </span>
              )}
              <div className="flex justify-center">
                <Avatar id={g.avatar} size={64} tile={false} bob={selected} />
              </div>
              <p className="font-display leading-tight font-semibold">{tg(`${g.id}.name`)}</p>
              {!g.live && <p className="font-hand text-sm">{t("soon")}</p>}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit && !busy) submit();
        }}
      >
        <section className="card mt-2 grid gap-5 p-4 md:grid-cols-2 md:gap-8 md:p-6">
          <div className="space-y-5">
            <div>
              <label htmlFor="event" className="label">
                {t("eventName")}
              </label>
              <input id="event" className="input" value={eventName} maxLength={40} onChange={(e) => setEventName(e.target.value)} />
              <p className="mt-1 text-right text-xs font-bold text-ink-soft">{t("counter", { count: eventName.length, max: 40 })}</p>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-lg font-semibold">{t("playing")}</p>
                <p className="text-sm font-semibold text-ink-soft">{t("playingHint")}</p>
              </div>
              <Toggle on={hostPlays} onChange={setHostPlays} label={t("playing")} />
            </div>
            {hostPlays && (
              <div>
                <label htmlFor="host-name" className="label">
                  {t("yourName")}
                </label>
                <input id="host-name" className="input" maxLength={20} placeholder={t("yourNamePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            )}
            <p className="rounded-2xl border-2 border-dashed border-ink/40 p-3 text-sm font-semibold text-ink-soft">{t("laterNote")}</p>
          </div>
          {hostPlays && (
            <div>
              <p className="label">{t("yourLook")}</p>
              <AvatarPicker value={avatar} onChange={setAvatar} size={64} />
            </div>
          )}
        </section>

        {error && <p className="mt-4 rounded-2xl border-[3px] border-ink bg-cherry p-3 font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>}

        <button className="btn btn-primary mt-6 h-16 w-full text-xl md:ml-auto md:flex md:w-80" disabled={!canSubmit || busy}>
          {busy ? <Spinner className="size-6" /> : <Gift className="size-6" strokeWidth={2.5} />} {busy ? t("creating") : t("submit")}
        </button>
      </form>

      <Sheet open={!!created} onClose={() => {}} dismissible={false} title={t("saveTitle")}>
        <div className="relative mb-4 flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-cherry p-3 text-white">
          <AlertTriangle className="size-7 shrink-0" strokeWidth={2.5} />
          <p className="font-bold">{t("saveWarning")}</p>
        </div>
        <div className="relative rounded-2xl border-[3px] border-ink bg-white p-3">
          <Doodle kind="sparkle" color="#ffd43b" className="absolute -top-3 -left-3 size-7" />
          <p className="font-mono text-sm break-all">{hostLink}</p>
          <div className="mt-3 flex gap-2">
            <CopyButton text={hostLink} label={t("copyHostLink")} className="btn btn-sm btn-dark flex-1" />
            <button type="button" className="btn btn-sm flex-1" onClick={() => navigator.share?.({ title: t("shareTitle"), url: hostLink }).catch(() => {})}>
              {t("sendToMyself")}
            </button>
          </div>
        </div>
        <label className="mt-4 flex cursor-pointer items-center gap-3 font-bold">
          <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-6 accent-orange" />
          {t("savedCheck")}
        </label>
        <button className="btn btn-primary mt-4 w-full" disabled={!saved} onClick={() => created && router.push(`/h/${created.hostToken}`, { transitionTypes: ["nav-forward"] })}>
          {t("openRoom")}
        </button>
        <div className="mt-3 text-center">
          <Sticker tilt={-3} color="bg-lilac">
            {t("bookmark")}
          </Sticker>
        </div>
      </Sheet>
    </Phone>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<Loading />}>
      <CreateRoom />
    </Suspense>
  );
}
