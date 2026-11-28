"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Spinner } from "@/components/PartyLoader";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { FloatingDoodles, Phone, Sticker, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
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
    const res = await api<{ playerToken: string }>(`/api/rooms/${encodeURIComponent(room.code)}/join`, { method: "POST", body: { name, avatar } });
    if (!res.ok) {
      setBusy(false);
      if (res.error === "room_ended") return setEnded(true);
      if (res.error.startsWith("name_")) setStep(1);
      return setError(res.error);
    }
    saveSeat({ kind: "player", token: res.data.playerToken, code: room.code, eventName: room.eventName, name: name.trim(), avatar, expiresAt: room.expiresAt });
    router.replace(`/p/${res.data.playerToken}?new=1`, { transitionTypes: ["nav-forward"] });
  }

  if (ended) return <RoomEnded />;

  const steps = [t("stepCode"), t("stepName"), t("stepAvatar")];

  return (
    <Phone className="relative">
      <FloatingDoodles />
      <TopBar back={step === 0 ? "/" : undefined} title={room?.eventName ?? t("title")} />
      <div className="md:mt-6 md:rounded-[28px] md:border-[3px] md:border-ink md:bg-white md:p-8 md:shadow-pop-lg">
        <ol className="mb-6 flex gap-2">
          {steps.map((s, i) => (
            <li key={s} className="flex-1">
              <button
                type="button"
                disabled={i >= step || busy}
                onClick={() => setStep(i)}
                className={`block h-3 w-full rounded-full border-2 border-ink ${i <= step ? "bg-orange" : "bg-white"}`}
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
            <Link transitionTypes={["nav-forward"]} href={seatHref(existing)} className="btn btn-sm btn-dark">
              {t("continue", { name: existing.name ?? "" })}
            </Link>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} transition={{ duration: 0.18 }}>
            {step === 0 && (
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
                <div className="mb-5 flex items-center gap-4">
                  <motion.div key={avatar} initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
                    <Avatar id={avatar ?? "bear"} size={88} className={avatar ? "" : "opacity-40 grayscale"} />
                  </motion.div>
                  <div>
                    <h2 className="font-display text-3xl leading-tight font-bold">{t("avatarTitle")}</h2>
                    <p className="font-semibold text-ink-soft">{avatar ? t("avatarHint", { name: name.trim(), avatar: ta(avatar) }) : t("avatarHintEmpty")}</p>
                  </div>
                </div>
                <AvatarPicker value={avatar} onChange={setAvatar} />
                {error && <p className="mt-3 font-bold text-cherry">{errText(error)}</p>}
                <div className="sticky bottom-4 mt-6">
                  <button className="btn btn-primary w-full" disabled={!avatar || busy} onClick={join}>
                    {busy ? t("joining") : t("submit")} {busy ? <Spinner /> : <ArrowRight className="size-5" strokeWidth={3} />}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {room && (
        <div className="mt-8 text-center">
          <Sticker tilt={2} color="bg-white">
            {t("roomSticker", { code: room.code })}
          </Sticker>
        </div>
      )}
    </Phone>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <JoinFlow />
    </Suspense>
  );
}
