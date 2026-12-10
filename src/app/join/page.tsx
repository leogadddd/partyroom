"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Spinner } from "@/components/PartyLoader";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { Doodle, Phone, Sticker, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
import { play } from "@/lib/client/sound";
import { getSeats, saveSeat, seatHref, type Seat } from "@/lib/client/seats";
import { normalizeCode } from "@/lib/codes";
import type { PublicRoom } from "@/lib/types";

function JoinFlow() {
  const t = useTranslations("join");
  const te = useTranslations("errors");
  const ta = useTranslations("avatars");
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState(params.get("code")?.toUpperCase() ?? "");
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [ended, setEnded] = useState(false);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [existing, setExisting] = useState<Seat | null>(null);
  // Locked rooms: the code step turns into a password step before name and avatar.
  const [needPw, setNeedPw] = useState(false);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const autoChecked = useRef(false);

  const errText = (code: string) => (te.has(code) ? te(code) : te("generic"));

  async function checkCode(input: string) {
    const norm = normalizeCode(input);
    if (!norm) return setError("room_not_found");
    setBusy(true);
    setError(null);
    const res = await api<PublicRoom>(`/api/rooms/${encodeURIComponent(norm)}`);
    setBusy(false);
    if (!res.ok) {
      if (res.error === "room_ended") return setEnded(true);
      return setError(res.error);
    }
    if (!res.data.joinable) return setError(res.data.status === "lobby" ? "room_full" : "room_closed");
    setCode(res.data.code);
    setRoom(res.data);
    setExisting(getSeats().find((s) => s.kind === "player" && s.code === res.data.code) ?? null);
    if (res.data.locked) setNeedPw(true);
    else setStep(1);
  }

  async function unlock() {
    if (!room) return;
    setBusy(true);
    setError(null);
    const res = await api(`/api/rooms/${encodeURIComponent(room.code)}/unlock`, { method: "POST", body: { password } });
    setBusy(false);
    if (!res.ok) {
      play("wiggle");
      return setError(res.error);
    }
    play("unwrap");
    setNeedPw(false);
    setStep(1);
  }

  // QR / link with ?code= → check it straight away.
  useEffect(() => {
    if (autoChecked.current || !params.get("code")) return;
    autoChecked.current = true;

    checkCode(params.get("code")!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function join() {
    if (!room || !avatar) return;
    setBusy(true);
    setError(null);
    const res = await api<{ playerToken: string }>(`/api/rooms/${encodeURIComponent(room.code)}/join`, { method: "POST", body: { name, avatar, password: room.locked ? password : undefined } });
    if (!res.ok) {
      setBusy(false);
      if (res.error === "room_ended") return setEnded(true);
      if (res.error.startsWith("name_")) setStep(1);
      // Host changed the password while they were picking a look.
      if (res.error === "wrong_password") {
        setNeedPw(true);
        setStep(0);
      }
      return setError(res.error);
    }
    saveSeat({ kind: "player", token: res.data.playerToken, code: room.code, eventName: room.eventName, name: name.trim(), avatar, expiresAt: room.expiresAt });
    router.replace(`/p/${res.data.playerToken}?new=1`);
  }

  if (ended) return <RoomEnded />;

  const steps = [t("stepCode"), t("stepName"), t("stepAvatar")];

  return (
    <Phone size="lg" fit className="relative">
      <TopBar back="/" onBack={step > 0 ? () => setStep(step - 1) : undefined} title={room?.eventName ?? t("title")} />
      <div className="flex min-h-0 flex-1 md:my-auto md:flex-none md:grid md:grid-cols-[1fr_1.15fr] md:overflow-hidden md:rounded-[28px] md:border-[3px] md:border-edge md:bg-white md:shadow-pop-lg">
        <JoinSide />
        <div className="min-h-0 flex-1 md:p-8">
        <ol className="mb-4 flex gap-2">
          {steps.map((s, i) => (
            <li key={s} className="flex-1">
              <button
                type="button"
                disabled={i >= step || busy}
                onClick={() => setStep(i)}
                className={`block h-3 w-full rounded-full border-2 border-edge ${i <= step ? "bg-orange" : "bg-white"}`}
                aria-label={s}
              />
              <p className={`mt-1 text-xs font-bold ${i === step ? "text-ink" : "text-ink-soft"}`}>{s}</p>
            </li>
          ))}
        </ol>

        {existing && step > 0 && (
          <div className="card mb-5 flex flex-wrap items-center gap-3 bg-mint p-3">
            <Avatar id={existing.avatar ?? "bear"} size={44} />
            <p className="min-w-40 flex-1 text-sm font-bold">{t("welcomeBack", { event: existing.eventName, name: existing.name ?? "" })}</p>
            <Link href={seatHref(existing)} className="btn btn-sm btn-dark">
              {t("continue", { name: existing.name ?? "" })}
            </Link>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} transition={{ duration: 0.18 }}>
            {step === 0 && needPw && room && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (password.trim() && !busy) unlock();
                }}
              >
                <motion.div
                  key={error ?? "lock"}
                  animate={error ? { x: [0, -10, 10, -6, 6, 0] } : { rotate: [0, -8, 8, 0] }}
                  transition={error ? { duration: 0.4 } : { duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
                  className="mb-4 flex size-16 items-center justify-center rounded-2xl border-[3px] border-edge bg-butter shadow-pop-sm"
                >
                  <LockKeyhole className="size-8" strokeWidth={2.5} />
                </motion.div>
                <h2 className="mb-1 font-display text-3xl font-bold">{t("passwordTitle")}</h2>
                <p className="mb-5 font-semibold text-ink-soft">{t("passwordHint")}</p>
                <div className="relative">
                  <input
                    className={`input h-16 pr-14 text-xl ${error ? "ring-4 ring-cherry/50" : ""}`}
                    type={showPw ? "text" : "password"}
                    placeholder={t("passwordPlaceholder")}
                    value={password}
                    maxLength={32}
                    autoFocus
                    autoComplete="off"
                    aria-label={t("passwordTitle")}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl hover:bg-cream-deep"
                    onClick={() => setShowPw(!showPw)}
                    aria-label={showPw ? t("hide") : t("show")}
                    aria-pressed={showPw}
                  >
                    {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
                {error && <p className="mt-2 font-bold text-cherry">{errText(error)}</p>}
                <button className="btn btn-primary mt-5 w-full" disabled={!password.trim() || busy}>
                  {busy ? t("unlocking") : t("unlock")} {busy ? <Spinner /> : <ArrowRight className="size-5" strokeWidth={3} />}
                </button>
                <button
                  type="button"
                  className="mt-3 w-full text-sm font-bold text-ink-soft underline"
                  onClick={() => {
                    setNeedPw(false);
                    setRoom(null);
                    setPassword("");
                    setError(null);
                  }}
                >
                  {t("differentCode")}
                </button>
              </form>
            )}

            {step === 0 && !needPw && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.trim() && !busy) checkCode(code);
                }}
              >
                <h2 className="mb-1 font-display text-3xl font-bold">{t("codeTitle")}</h2>
                <p className="mb-5 font-semibold text-ink-soft">{t("codeHint")}</p>
                <input
                  className={`input h-20 text-center font-display text-4xl tracking-[0.15em] uppercase ${error ? "ring-4 ring-cherry/50" : ""}`}
                  placeholder="BELL-42"
                  value={code}
                  maxLength={10}
                  autoFocus
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-label={t("codeTitle")}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setError(null);
                  }}
                />
                {error && <p className="mt-2 font-bold text-cherry">{errText(error)}</p>}
                <button className="btn btn-primary mt-5 w-full" disabled={!code.trim() || busy}>
                  {busy ? t("checking") : t("stepName")} {busy ? <Spinner /> : <ArrowRight className="size-5" strokeWidth={3} />}
                </button>
              </form>
            )}

            {step === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return setError("name_required");
                  setError(null);
                  setStep(2);
                }}
              >
                <h2 className="mb-1 font-display text-3xl font-bold">{t("nameTitle")}</h2>
                <p className="mb-5 font-semibold text-ink-soft">{t("nameHint")}</p>
                <input
                  className={`input ${error ? "ring-4 ring-cherry/50" : ""}`}
                  placeholder={t("namePlaceholder")}
                  value={name}
                  maxLength={20}
                  autoFocus
                  autoComplete="nickname"
                  aria-label={t("namePlaceholder")}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                />
                <div className="mt-1.5 flex justify-between gap-2 text-sm font-bold">
                  <span className="text-cherry">{error ? errText(error) : ""}</span>
                  <span className="text-ink-soft">{name.length}/20</span>
                </div>
                <button className="btn btn-primary mt-5 w-full">
                  {t("stepAvatar")} <ArrowRight className="size-5" strokeWidth={3} />
                </button>
              </form>
            )}

            {step === 2 && (
              <div>
                <div className="mb-4 flex items-center gap-4">
                  <motion.div key={avatar} initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
                    <Avatar id={avatar ?? "bear"} size={72} className={avatar ? "" : "opacity-40 grayscale"} />
                  </motion.div>
                  <div>
                    <h2 className="font-display text-3xl leading-tight font-bold">{t("avatarTitle")}</h2>
                    <p className="font-semibold text-ink-soft">{avatar ? t("avatarHint", { name: name.trim(), avatar: ta(avatar) }) : t("avatarHintEmpty")}</p>
                  </div>
                </div>
                <AvatarPicker value={avatar} onChange={setAvatar} compact />
                {error && <p className="mt-3 font-bold text-cherry">{errText(error)}</p>}
                <div className="mt-4">
                  <button className="btn btn-primary w-full" disabled={!avatar || busy} onClick={join}>
                    {busy ? t("joining") : t("submit")} {busy ? <Spinner /> : <ArrowRight className="size-5" strokeWidth={3} />}
                  </button>
                  <p className="mt-2 text-center text-xs font-semibold text-ink-soft">
                    {t.rich("agreeNote", {
                      terms: (c) => (
                        <Link href="/terms" target="_blank" className="underline underline-offset-2">
                          {c}
                        </Link>
                      ),
                      privacy: (c) => (
                        <Link href="/privacy" target="_blank" className="underline underline-offset-2">
                          {c}
                        </Link>
                      ),
                    })}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        </div>
      </div>

      {room && (
        <div className="mt-3 shrink-0 text-center">
          <Sticker tilt={2} color="bg-white">
            {t("roomSticker", { code: room.code })}
          </Sticker>
        </div>
      )}
    </Phone>
  );
}

/** Tablets and desktops: a friendly panel beside the steps. */
function JoinSide() {
  const t = useTranslations("join");
  return (
    <aside className="relative hidden flex-col items-center justify-center overflow-hidden bg-sky p-8 text-center md:flex">
      <Doodle kind="sparkle" color="#fff" className="pr-float absolute top-8 left-8 size-9" />
      <Doodle kind="star" color="#ffd43b" className="pr-float absolute right-10 bottom-10 size-10" />
      <div className="flex -space-x-4">
        {["fox", "panda", "bunny"].map((a, i) => (
          <span key={a} style={{ rotate: `${(i - 1) * 9}deg`, translate: `0 ${i === 1 ? -10 : 0}px` }}>
            <Avatar id={a} size={96} bob />
          </span>
        ))}
      </div>
      <p className="mt-5 font-display text-4xl leading-tight font-bold">{t("sideTitle")}</p>
      <p className="mt-1 font-semibold text-ink-soft">{t("sideBody")}</p>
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

export default function JoinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <JoinFlow />
    </Suspense>
  );
}
