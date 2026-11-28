"use client";

import { ArrowRight, Crown, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Doodle, Phone, Sticker, TopBar } from "@/components/ui";
import { forgetSeat, getSeats, seatHref, type Seat } from "@/lib/client/seats";
import { GAMES } from "@/lib/games";

export default function Home() {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const tg = useTranslations("games");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [seats, setSeats] = useState<Seat[]>([]);

  useEffect(() => {
    // localStorage is only readable after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSeats(getSeats());
  }, []);

  return (
    <Phone>
      <TopBar
        right={
          <Link href="/mockups" className="chip bg-lilac">
            <Sparkles className="size-4" /> {tc("screens")}
          </Link>
        }
      />

      <section className="relative mt-2 mb-7">
        <Doodle kind="star" color="#4169f0" className="absolute -top-2 right-2 size-10 rotate-12" />
        <Doodle kind="burst" color="#ff962e" className="absolute top-16 -right-1 size-8" />
        <h1 className="font-display text-[2.6rem] leading-[1.05] font-bold tracking-tight">
          {t("titleBefore")}{" "}
          <span className="relative inline-block text-orange">
            {t("titleHighlight")}
            <Doodle kind="underline" color="#ff962e" className="absolute -bottom-2 left-0 h-3 w-full" />
          </span>{" "}
          {t("titleAfter")}
        </h1>
        <p className="mt-3 max-w-[18rem] text-lg font-semibold text-ink-soft">{t("subtitle")}</p>
      </section>

      {seats.length > 0 && (
        <section className="mb-6">
          <h2 className="label">{t("yourRooms")}</h2>
          <ul className="space-y-2">
            {seats.slice(0, 4).map((s) => (
              <li key={s.token} className="card flex items-center gap-3 p-2.5">
                <Link href={seatHref(s)} className="flex min-w-0 flex-1 items-center gap-3">
                  {s.kind === "host" ? (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-sun">
                      <Crown className="size-5" strokeWidth={2.5} />
                    </span>
                  ) : (
                    <Avatar id={s.avatar ?? "bear"} size={44} />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-display font-semibold">{s.eventName}</span>
                    <span className="block truncate text-sm font-bold text-ink-soft">
                      {s.kind === "host" ? t("asHost") : t("asPlayer", { name: s.name ?? "" })} · {s.code}
                    </span>
                  </span>
                </Link>
                <button
                  className="rounded-lg p-1.5 text-ink-soft hover:bg-cream"
                  aria-label={t("forget")}
                  onClick={() => {
                    forgetSeat(s.token);
                    setSeats(getSeats());
                  }}
                >
                  <X className="size-4" strokeWidth={3} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card relative bg-butter p-4">
        <Sticker className="absolute -top-4 right-4" tilt={6} color="bg-white">
          {t("codeSticker")}
        </Sticker>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) router.push(`/join?code=${encodeURIComponent(code.trim())}`);
          }}
        >
          <label htmlFor="code" className="label">
            {t("codeLabel")}
          </label>
          <div className="flex gap-2">
            <input
              id="code"
              className="input font-display tracking-[0.12em] uppercase"
              placeholder={t("codePlaceholder")}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={10}
            />
            <button className="btn btn-dark shrink-0 px-4" aria-label={t("joinAria")} disabled={!code.trim()}>
              {t("join")} <ArrowRight className="size-5" strokeWidth={3} />
            </button>
          </div>
        </form>
      </section>

      <Link href="/create" className="btn btn-primary mt-4 h-16 w-full text-xl">
        <Plus className="size-6" strokeWidth={3} /> {t("create")}
      </Link>

      <div className="mt-9 mb-3 flex items-end justify-between">
        <h2 className="font-display text-2xl font-semibold">{t("games")}</h2>
        <span className="font-hand text-lg text-ink-soft">{t("gamesNote")}</span>
      </div>
      <section className="grid grid-cols-2 gap-3.5">
        {GAMES.map((g, i) => {
          const inner = (
            <div className={`tile relative flex h-full flex-col p-3 ${g.tile}`}>
              {g.live ? (
                <Sticker className="absolute -top-3 -right-2 z-10" tilt={8} color="bg-cherry text-white">
                  {t("new")}
                </Sticker>
              ) : (
                <Sticker className="absolute -top-3 -right-2 z-10 text-base" tilt={i % 2 ? -6 : 6} color="bg-white">
                  {t("comingSoon")}
                </Sticker>
              )}
              <div className="flex justify-center py-2">
                <Avatar id={g.avatar} size={84} tile={false} className={g.live ? "" : "grayscale-[35%]"} />
              </div>
              <p className="text-xs font-bold text-ink-soft">{tg(`${g.id}.blurb`)}</p>
              <p className="font-display text-lg leading-tight font-semibold">{tg(`${g.id}.name`)}</p>
            </div>
          );
          return g.live ? (
            <Link key={g.id} href={`/create?game=${g.id}`} className="block transition-transform active:translate-x-[3px] active:translate-y-[3px]">
              {inner}
            </Link>
          ) : (
            <div key={g.id} aria-disabled>
              {inner}
            </div>
          );
        })}
      </section>

      <p className="mt-10 text-center font-hand text-xl text-ink-soft">{t("footer")}</p>
    </Phone>
  );
}
