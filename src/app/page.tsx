"use client";

import { motion } from "framer-motion";
import { ArrowRight, Clock, Crown, Gift, Heart, Lock, Plus, QrCode, Smartphone, Sparkles, UserX, Users, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { GiftBox } from "@/components/GiftBox";
import { HeroScene } from "@/components/HeroScene";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Doodle, FloatingDoodles, Sticker } from "@/components/ui";
import { forgetSeat, getSeats, seatHref, type Seat } from "@/lib/client/seats";
import { GAMES } from "@/lib/games";

/** Fades a section up as it scrolls into view. */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 140, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}

export default function Landing() {
  const t = useTranslations("home");
  const tl = useTranslations("landing");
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

  const steps = [
    { icon: Crown, color: "bg-sun", title: tl("step1Title"), body: tl("step1Body") },
    { icon: QrCode, color: "bg-sky", title: tl("step2Title"), body: tl("step2Body") },
    { icon: Smartphone, color: "bg-mint", title: tl("step3Title"), body: tl("step3Body") },
  ];
  const santaPoints = [
    { icon: Lock, text: tl("santa1") },
    { icon: Gift, text: tl("santa2") },
    { icon: Heart, text: tl("santa3") },
    { icon: Users, text: tl("santa4") },
  ];
  const promises = [
    { icon: UserX, color: "bg-pink", title: tl("promise1Title"), body: tl("promise1Body") },
    { icon: Clock, color: "bg-lilac", title: tl("promise2Title"), body: tl("promise2Body") },
    { icon: Smartphone, color: "bg-butter", title: tl("promise3Title"), body: tl("promise3Body") },
  ];

  return (
    <div className="relative flex-1 overflow-x-clip">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b-[3px] border-transparent bg-cream/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <Link href="/" className="group flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
            <span className="pr-wiggle-hover inline-block">
              <Avatar id="santa" size={36} alive />
            </span>
            {tc("brand")}
            <span className="-ml-2 text-orange">.</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#how" className="hidden rounded-xl px-3 py-2 font-display font-semibold hover:bg-white md:block">
              {tl("navHow")}
            </a>
            <a href="#games" className="hidden rounded-xl px-3 py-2 font-display font-semibold hover:bg-white md:block">
              {tl("navGames")}
            </a>
            <ThemeToggle className="size-11" />
            <Link transitionTypes={["nav-forward"]} href="/join" className="btn btn-sm hidden sm:inline-flex">
              {tl("navJoin")}
            </Link>
            <Link transitionTypes={["nav-forward"]} href="/create" className="btn btn-sm btn-primary">
              <Plus className="size-4" strokeWidth={3} /> {tl("navCreate")}
            </Link>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative">
        <FloatingDoodles />
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-6 pb-10 md:px-8 md:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-16 lg:pb-20">
          <div className="relative">
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.1 }}
              className="mb-4 w-fit"
            >
              <Sticker tilt={0} color="bg-white">
                {tl("heroSticker")}
              </Sticker>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 120, damping: 16 }}
              className="font-display text-[2.75rem] leading-[1.02] font-bold tracking-tight sm:text-6xl lg:text-7xl"
            >
              {t("titleBefore")}{" "}
              <span className="relative inline-block text-orange">
                {t("titleHighlight")}
                <motion.span
                  className="absolute -bottom-2 left-0 block h-3 w-full lg:h-4"
                  initial={{ clipPath: "inset(0 100% 0 0)" }}
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
                >
                  <Doodle kind="underline" color="#ff962e" className="h-full w-full" />
                </motion.span>
              </span>{" "}
              {t("titleAfter")}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-4 max-w-md text-lg font-semibold text-ink-soft md:text-xl"
            >
              {tl("heroBody")}
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-7 max-w-lg">
              <div className="card relative bg-butter p-4">
                <Sticker className="absolute -top-4 right-4" tilt={6} color="bg-white">
                  {t("codeSticker")}
                </Sticker>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (code.trim()) router.push(`/join?code=${encodeURIComponent(code.trim())}`, { transitionTypes: ["nav-forward"] });
                  }}
                >
                  <label htmlFor="code" className="label">
                    {t("codeLabel")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="code"
                      className="input min-w-0 font-display tracking-[0.12em] uppercase"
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
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link transitionTypes={["nav-forward"]} href="/create" className="btn btn-primary h-16 w-full text-xl whitespace-nowrap sm:w-auto sm:px-8">
                  <Plus className="size-6" strokeWidth={3} /> {t("create")}
                </Link>
                <span className="mx-auto flex items-center gap-1 font-hand text-xl text-ink-soft sm:mx-0">
                  <Doodle kind="arrow" color="#6b5d53" className="hidden w-12 -scale-x-100 sm:block" /> {tl("heroFree")}
                </span>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9, rotate: 4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 110, damping: 15, delay: 0.2 }}
          >
            <HeroScene />
          </motion.div>
        </div>
      </section>

      {/* returning players */}
      {seats.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
          <h2 className="label">{t("yourRooms")}</h2>
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {seats.slice(0, 6).map((s) => (
              <li key={s.token} className="card lift flex items-center gap-3 p-2.5">
                <Link transitionTypes={["nav-forward"]} href={seatHref(s)} className="flex min-w-0 flex-1 items-center gap-3">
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

      {/* avatar parade */}
      <div className="-rotate-1 overflow-hidden border-y-[3px] border-ink bg-ink py-3" aria-hidden>
        {/* Own GPU layer and no blinking inside, so sliding it never repaints. */}
        <div className="pr-marquee flex w-max gap-3 will-change-transform [contain:paint]" style={{ ["--d" as string]: "50s" }}>
          {[...AVATAR_IDS, ...AVATAR_IDS].map((id, i) => (
            <Avatar key={i} id={id} size={56} alive={false} />
          ))}
        </div>
      </div>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 md:px-8 lg:py-24">
        <Reveal className="mb-10 text-center">
          <p className="font-hand text-2xl text-orange">{tl("howKicker")}</p>
          <h2 className="font-display text-4xl font-bold md:text-5xl">{tl("howTitle")}</h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1}>
              <div className="card lift relative h-full p-6">
                <span className="absolute -top-4 -left-3 flex size-10 items-center justify-center rounded-full border-[3px] border-ink bg-orange font-display text-xl font-bold text-white shadow-pop-sm">
                  {i + 1}
                </span>
                <span className={`mb-4 flex size-14 items-center justify-center rounded-2xl border-[3px] border-ink ${s.color}`}>
                  <s.icon className="size-7" strokeWidth={2.5} />
                </span>
                <h3 className="font-display text-2xl font-semibold">{s.title}</h3>
                <p className="mt-1 font-semibold text-ink-soft">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Secret Santa spotlight */}
      <section className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal>
          <div className="card relative grid items-center gap-8 overflow-hidden bg-pink p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
            <Doodle kind="sparkle" color="#fff" className="pr-float absolute top-6 right-8 size-10" />
            <Doodle kind="star" color="#ffd43b" className="pr-float absolute bottom-6 left-[45%] size-12" />
            <div>
              <Sticker color="bg-cherry text-white" tilt={-4}>
                {t("new")}
              </Sticker>
              <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">{tl("santaTitle")}</h2>
              <p className="mt-2 text-lg font-semibold">{tl("santaBody")}</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {santaPoints.map((p) => (
                  <li key={p.text} className="flex items-start gap-2.5 rounded-2xl border-[3px] border-ink bg-white/80 p-3 font-bold">
                    <p.icon className="mt-0.5 size-5 shrink-0 text-cherry" strokeWidth={2.5} />
                    {p.text}
                  </li>
                ))}
              </ul>
              <Link href="/create?game=santa" className="btn btn-dark mt-6">
                {tl("santaCta")} <ArrowRight className="size-5" strokeWidth={3} />
              </Link>
            </div>
            <RevealCard />
          </div>
        </Reveal>
      </section>

      {/* games */}
      <section id="games" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 md:px-8 lg:py-24">
        <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-hand text-2xl text-orange">{tl("gamesKicker")}</p>
            <h2 className="font-display text-4xl font-bold md:text-5xl">{t("games")}</h2>
          </div>
          <span className="font-hand text-xl text-ink-soft">{t("gamesNote")}</span>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {GAMES.map((g, i) => {
            const inner = (
              <div className={`tile relative flex h-full flex-col p-3 md:p-4 ${g.tile} ${g.live ? "lift" : ""}`}>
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
                  <Avatar id={g.avatar} size={96} tile={false} bob={g.live} className={g.live ? "" : "grayscale-[35%]"} />
                </div>
                <p className="text-xs font-bold text-ink-soft md:text-sm">{tg(`${g.id}.blurb`)}</p>
                <p className="font-display text-lg leading-tight font-semibold md:text-xl">{tg(`${g.id}.name`)}</p>
              </div>
            );
            return (
              <Reveal key={g.id} delay={(i % 4) * 0.06}>
                {g.live ? (
                  <Link transitionTypes={["nav-forward"]} href={`/create?game=${g.id}`} className="block h-full">
                    {inner}
                  </Link>
                ) : (
                  <div className="h-full" aria-disabled>
                    {inner}
                  </div>
                )}
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* promises */}
      <section className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {promises.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <div className={`tile h-full p-5 ${p.color}`}>
                <p.icon className="size-7" strokeWidth={2.5} />
                <h3 className="mt-2 font-display text-xl font-semibold">{p.title}</h3>
                <p className="font-semibold text-ink/75">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* final call */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 lg:py-24">
        <Reveal>
          <div className="card relative overflow-hidden bg-orange p-8 text-center text-white md:p-14">
            <Doodle kind="burst" color="#fff" className="pr-spin-slow absolute -top-4 -left-4 size-24 opacity-60" />
            <Doodle kind="star" color="#ffd43b" className="pr-float absolute right-8 bottom-6 size-14" />
            <div className="mb-4 flex justify-center -space-x-3">
              {["fox", "panda", "bunny", "reindeer", "penguin"].map((id, i) => (
                <span key={id} style={{ rotate: `${(i - 2) * 6}deg` }}>
                  <Avatar id={id} size={60} bob />
                </span>
              ))}
            </div>
            <h2 className="font-display text-4xl font-bold md:text-6xl">{tl("ctaTitle")}</h2>
            <p className="mx-auto mt-2 max-w-md text-lg font-semibold text-white/90">{tl("ctaBody")}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link transitionTypes={["nav-forward"]} href="/create" className="btn h-16 px-8 text-xl text-ink">
                <Plus className="size-6" strokeWidth={3} /> {t("create")}
              </Link>
              <Link transitionTypes={["nav-forward"]} href="/join" className="btn btn-dark h-16 px-8 text-xl">
                {tl("navJoin")}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t-[3px] border-ink bg-cream-deep">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center md:flex-row md:px-8 md:text-left">
          <p className="font-display text-xl font-bold">
            {tc("brand")}
            <span className="text-orange">.</span>
          </p>
          <p className="font-hand text-xl text-ink-soft">{t("footer")}</p>
          <Link href="/mockups" className="chip bg-lilac">
            <Sparkles className="size-4" /> {tc("screens")}
          </Link>
        </div>
      </footer>
    </div>
  );
}

/** A Secret Santa reveal card that flips between the envelope and the match. */
function RevealCard() {
  const tl = useTranslations("landing");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setOpen((o) => !o), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <button type="button" onClick={() => setOpen((o) => !o)} className="mx-auto block w-full max-w-xs [perspective:1000px]" aria-label={tl("revealAria")}>
      <motion.div className="relative aspect-[4/5] [transform-style:preserve-3d]" animate={{ rotateY: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 90, damping: 14 }}>
        <div className="card absolute inset-0 flex flex-col items-center justify-center bg-lilac p-5 [backface-visibility:hidden]">
          <GiftBox size={130} />
          <p className="mt-3 font-display text-2xl font-bold">{tl("revealFront")}</p>
          <p className="font-hand text-lg text-ink-soft">{tl("revealTap")}</p>
        </div>
        <div className="card absolute inset-0 flex flex-col items-center justify-center bg-white p-5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p className="label">{tl("revealBackLabel")}</p>
          <Avatar id="reindeer" size={120} bob />
          <p className="mt-2 font-display text-3xl font-bold">Sam</p>
          <div className="mt-3 w-full space-y-1.5 text-left text-sm font-bold">
            <p className="rounded-xl border-2 border-ink bg-butter px-3 py-1.5">🧦 {tl("revealWish1")}</p>
            <p className="rounded-xl border-2 border-ink bg-mint px-3 py-1.5">📚 {tl("revealWish2")}</p>
          </div>
        </div>
      </motion.div>
    </button>
  );
}
