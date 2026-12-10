"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Eye, EyeOff, Gift, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Spinner } from "@/components/PartyLoader";
import { Loading } from "@/components/RoomEnded";
import { SaveHostLinkSheet } from "@/components/SaveHostLink";
import { Doodle, Phone, Toggle, TopBar } from "@/components/ui";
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
  const te = useTranslations("errors");
  const ts = useTranslations("setup");
  const router = useRouter();
  const params = useSearchParams();
  // A link can preselect a game, but only one you can actually start.
  const [game, setGame] = useState<string>(() => {
    const asked = params.get("game");
    return GAMES.some((g) => g.live && g.id === asked) ? asked! : "santa";
  });
  // Untouched name follows the game: "Secret Santa" or "Game night".
  const [typedName, setEventName] = useState<string | null>(null);
  const [hostPlays, setHostPlays] = useState(true);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [agreed, setAgreed] = useState(false);

  const eventName = typedName ?? (game === "santa" ? t("eventNameDefault") : t("eventNameTools"));
  const canSubmit = eventName.trim() && (!hostPlays || (name.trim() && avatar)) && agreed;

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await api<Created>("/api/rooms", {
      method: "POST",
      body: { game, eventName, hostPlays, hostName: name, hostAvatar: avatar, password: password.trim() || null },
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

  const steps = [t("stepGame"), t("stepYou")];

  return (
    <Phone size="lg" fit className="relative">
      <TopBar back="/" onBack={step > 0 ? () => setStep(step - 1) : undefined} title={t("title")} />

      <div className="flex min-h-0 flex-1 flex-col md:my-auto md:flex-none md:grid md:grid-cols-[1fr_1.15fr] md:overflow-hidden md:rounded-[28px] md:border-[3px] md:border-edge md:bg-white md:shadow-pop-lg">
        {/* Wide screens: the party side. */}
        <SidePanel game={game} />

        <form
          className="flex min-h-0 flex-1 flex-col md:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 0) return eventName.trim() && setStep(1);
            if (canSubmit && !busy) submit();
          }}
        >
          <ol className="mb-4 flex shrink-0 gap-2">
            {steps.map((label, i) => (
              <li key={label} className="flex-1">
                <button
                  type="button"
                  disabled={i >= step || busy}
                  onClick={() => setStep(i)}
                  className={`block h-3 w-full rounded-full border-2 border-edge ${i <= step ? "bg-orange" : "bg-white"}`}
                  aria-label={label}
                />
                <p className={`mt-1 text-xs font-bold ${i === step ? "text-ink" : "text-ink-soft"}`}>{label}</p>
              </li>
            ))}
          </ol>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -30, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex min-h-0 flex-1 flex-col"
            >
              {step === 0 ? (
                <>
                  <h2 className="mb-2 font-display text-2xl font-bold">{t("pickGame")}</h2>
                  <GameCarousel value={game} onChange={setGame} />
                  <label htmlFor="event" className="label mt-2">
                    {t("eventName")}
                  </label>
                  <input id="event" className="input" value={eventName} maxLength={40} onChange={(e) => setEventName(e.target.value)} />
                  <label htmlFor="room-pw" className="label mt-1">
                    {ts("password")} <span className="font-sans text-xs normal-case">· {t("optional")}</span>
                  </label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" strokeWidth={2.5} />
                    <input
                      id="room-pw"
                      className="input h-12 pr-14 pl-11"
                      type={showPw ? "text" : "password"}
                      maxLength={32}
                      autoComplete="off"
                      placeholder={ts("passwordPlaceholder")}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl hover:bg-cream-deep"
                      onClick={() => setShowPw(!showPw)}
                      aria-label={showPw ? ts("hidePassword") : ts("showPassword")}
                      aria-pressed={showPw}
                    >
                      {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-ink-soft">{t("passwordHint")}</p>
                  <button className="btn btn-primary mt-auto h-14 w-full shrink-0 text-xl md:mt-6" disabled={!eventName.trim()}>
                    {t("next")} <ArrowRight className="size-5" strokeWidth={3} />
                  </button>
                </>
              ) : (
                <>
                  <div className="flex shrink-0 items-center justify-between gap-4 rounded-2xl border-[3px] border-edge bg-white px-4 py-3">
                    <div>
                      <p className="font-display text-lg font-semibold">{t("playing")}</p>
                      <p className="text-sm font-semibold text-ink-soft">{t("playingHint")}</p>
                    </div>
                    <Toggle on={hostPlays} onChange={setHostPlays} label={t("playing")} />
                  </div>
                  {hostPlays ? (
                    <>
                      <label htmlFor="host-name" className="label mt-3">
                        {t("yourName")}
                      </label>
                      <input id="host-name" className="input h-12 shrink-0" maxLength={20} placeholder={t("yourNamePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} />
                      <p className="label mt-3">{t("yourLook")}</p>
                      <AvatarPicker value={avatar} onChange={setAvatar} compact />
                    </>
                  ) : (
                    <p className="mt-4 rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-semibold text-ink-soft">{t("organiserNote")}</p>
                  )}
                  <label className="mt-auto flex shrink-0 cursor-pointer items-start gap-3 pt-4 text-sm font-semibold md:mt-6">
                    <input type="checkbox" className="peer sr-only" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                    <span
                      aria-hidden
                      className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border-[3px] border-edge transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-sun ${agreed ? "bg-orange text-white" : "bg-white"}`}
                    >
                      {agreed && <Check className="size-4" strokeWidth={4} />}
                    </span>
                    <span>
                      {t.rich("agree", {
                        terms: (c) => (
                          <Link href="/terms" target="_blank" className="underline decoration-2 underline-offset-2">
                            {c}
                          </Link>
                        ),
                        privacy: (c) => (
                          <Link href="/privacy" target="_blank" className="underline decoration-2 underline-offset-2">
                            {c}
                          </Link>
                        ),
                      })}
                    </span>
                  </label>
                  {error && <p className="mt-3 rounded-2xl border-[3px] border-edge bg-cherry p-3 font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>}
                  <button className="btn btn-primary mt-3 h-14 w-full shrink-0 text-xl" disabled={!canSubmit || busy} title={agreed ? undefined : t("agreeNeeded")}>
                    {busy ? <Spinner className="size-6" /> : <Gift className="size-6" strokeWidth={2.5} />} {busy ? t("creating") : t("submit")}
                  </button>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </form>
      </div>

      <SaveHostLinkSheet hostToken={created?.hostToken ?? null} code={created?.code} onOpen={(h) => router.push(`/h/${h}`)} />
    </Phone>
  );
}

/** Only games you can start today; the rest are on the landing page as "soon". */
const PICKABLE = GAMES.filter((g) => g.live);

/**
 * One big game at a time, with its neighbours peeking in at the sides.
 * Arrows, dots, swipes and the arrow keys all move it; the centre one is picked.
 */
function GameCarousel({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const t = useTranslations("create");
  const tg = useTranslations("games");
  const index = Math.max(0, PICKABLE.findIndex((g) => g.id === value));
  const [dir, setDir] = useState(1);
  const n = PICKABLE.length;
  const at = (i: number) => PICKABLE[((i % n) + n) % n];
  const g = at(index);

  function go(step: number) {
    setDir(step);
    onChange(at(index + step).id);
  }

  const arrow = "icon-btn z-10 size-11 shrink-0 bg-white disabled:opacity-40";
  return (
    <div
      className="shrink-0 pt-1 pb-3"
      role="group"
      aria-roledescription="carousel"
      aria-label={t("pickGame")}
      onKeyDown={(e) => {
        const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (!step) return;
        e.preventDefault();
        go(step);
      }}
    >
      <div className="flex items-center gap-2">
        <button type="button" className={arrow} onClick={() => go(-1)} aria-label={t("prevGame")}>
          <ChevronLeft className="size-6" strokeWidth={3} />
        </button>

        <div className="relative h-52 min-w-0 flex-1">
          {/* Neighbours peeking in, so it's clear there's more to see. */}
          {[-1, 1].map((side) => {
            const nb = at(index + side);
            return (
              <button
                key={`${side}-${nb.id}`}
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => go(side)}
                className={`tile absolute top-1/2 flex h-36 w-24 -translate-y-1/2 items-center justify-center opacity-60 ${nb.tile} ${side < 0 ? "left-0 -rotate-6" : "right-0 rotate-6"}`}
              >
                <Avatar id={nb.avatar} size={56} tile={false} alive={false} />
              </button>
            );
          })}

          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={g.id}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d * 120, opacity: 0, scale: 0.85, rotate: d * 6 }),
                center: { x: 0, opacity: 1, scale: 1, rotate: 0 },
                exit: (d: number) => ({ x: d * -120, opacity: 0, scale: 0.85, rotate: d * -6 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50 || info.velocity.x < -400) go(1);
                else if (info.offset.x > 50 || info.velocity.x > 400) go(-1);
              }}
              className={`tile absolute inset-y-0 left-1/2 flex w-[min(15rem,100%-3rem)] -translate-x-1/2 cursor-grab touch-pan-y flex-col items-center justify-center px-3 text-center active:cursor-grabbing ${g.tile}`}
              aria-live="polite"
            >
              <Avatar id={g.avatar} size={104} tile={false} bob />
              <p className="mt-1 font-display text-2xl leading-tight font-bold">{tg(`${g.id}.name`)}</p>
              <p className="text-sm font-semibold text-ink-soft">{tg(`${g.id}.blurb`)}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <button type="button" className={arrow} onClick={() => go(1)} aria-label={t("nextGame")}>
          <ChevronRight className="size-6" strokeWidth={3} />
        </button>
      </div>

      <div className="mt-3 flex justify-center gap-2">
        {PICKABLE.map((x, i) => (
          <button
            key={x.id}
            type="button"
            onClick={() => {
              setDir(i > index ? 1 : -1);
              onChange(x.id);
            }}
            aria-label={tg(`${x.id}.name`)}
            aria-current={i === index}
            className={`h-3 rounded-full border-2 border-edge transition-all ${i === index ? "w-7 bg-orange" : "w-3 bg-white"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Tablets and desktops: a friendly panel beside the form, showing what's about to happen. */
function SidePanel({ game }: { game: string }) {
  const t = useTranslations("create");
  const tg = useTranslations("games");
  const g = GAMES.find((x) => x.id === game) ?? GAMES[0];
  return (
    <aside className={`relative hidden flex-col items-center justify-center overflow-hidden p-8 text-center md:flex ${g.tile}`}>
      <Doodle kind="sparkle" color="#fff" className="pr-float absolute top-8 left-8 size-9" />
      <Doodle kind="star" color="#ffd43b" className="pr-float absolute right-10 bottom-10 size-10" />
      <Avatar key={g.id} id={g.avatar} size={150} tile={false} bob />
      <p className="mt-4 font-display text-4xl leading-tight font-bold">{tg(`${g.id}.name`)}</p>
      <p className="mt-1 font-semibold text-ink-soft">{tg(`${g.id}.blurb`)}</p>
      <ul className="mt-6 space-y-2 text-left font-bold">
        {[t("side1"), t("side2"), t("side3")].map((line, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-white font-display text-sm">{i + 1}</span>
            {line}
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<Loading size="md" />}>
      <CreateRoom />
    </Suspense>
  );
}
