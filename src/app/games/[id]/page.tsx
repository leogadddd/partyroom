import { ArrowRight, Clock, Crown, Dices, Gift, Heart, Lock, Palette, Play, QrCode, Shuffle, Smartphone, Sparkles, Tv, Users, Zap, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatars";
import { AvatarParade, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { Tutorial } from "@/components/Tutorial";
import { Doodle, Sticker } from "@/components/ui";
import { GAMES, type GameId } from "@/lib/games";
import { GUIDES, shotSrc } from "@/lib/guides";
import { Gallery } from "./Gallery";

const find = (id: string) => GAMES.find((g) => g.id === id);

// One icon per feature highlight.
const FEATURE_ICONS: Record<GameId, [LucideIcon, LucideIcon, LucideIcon]> = {
  santa: [Lock, Heart, Gift],
  coin: [Crown, Sparkles, Tv],
  dice: [Dices, Zap, Heart],
  picker: [Shuffle, Users, Smartphone],
  wheel: [Palette, Sparkles, Tv],
  score: [Smartphone, Users, Tv],
  tod: [Palette, Tv, Heart],
  mafia: [Lock, Crown, Sparkles],
};
const FEATURE_COLORS = ["bg-butter", "bg-sky", "bg-mint"];

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/games/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!find(id)) return {};
  const tg = await getTranslations("games");
  const t = await getTranslations("guide");
  const title = `${tg(`${id}.name`)}: ${t(`${id}.tagline`)}`;
  return {
    title,
    description: t(`${id}.about`),
    alternates: { canonical: `/games/${id}` },
    openGraph: { url: `/games/${id}`, title, description: t(`${id}.about`) },
  };
}

/** Two real screenshots in phone frames, with the game's mascot peeking out. */
function HeroPhones({ game, avatar }: { game: GameId; avatar: string }) {
  const frame = "absolute overflow-hidden rounded-[30px] border-[4px] border-edge bg-ink p-1.5 shadow-pop-lg";
  return (
    <div className="relative mx-auto h-[26rem] w-[19rem] md:h-[32rem] md:w-[23rem]" aria-hidden>
      <div className={`${frame} top-6 left-0 h-[85%] -rotate-[8deg]`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shotSrc(game, 2)} alt="" className="h-full w-auto rounded-[22px] object-cover object-top" />
      </div>
      <div className={`${frame} top-0 right-0 h-[92%] rotate-[5deg]`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shotSrc(game, 3)} alt="" className="h-full w-auto rounded-[22px] object-cover object-top" />
      </div>
      <div className="absolute -right-4 -bottom-2 rotate-6 md:-right-10">
        <Avatar id={avatar} size={110} bob />
      </div>
      <Doodle kind="burst" color="#ff962e" className="pr-float absolute -top-4 -left-6 size-14" />
      <Doodle kind="sparkle" color="#4169f0" className="pr-float absolute bottom-16 -left-8 size-10" />
    </div>
  );
}

/** One game's page on the Partyroom website: what it is, real screens, a tutorial, and the way in. */
export default async function GamePage({ params }: PageProps<"/games/[id]">) {
  const { id } = await params;
  const g = find(id);
  if (!g) notFound();
  const game = g.id as GameId;
  const tg = await getTranslations("games");
  const t = await getTranslations("guide");
  const tp = await getTranslations("gamePage");
  const tl = await getTranslations("landing");
  const solo = "solo" in g;
  const { steps, shots } = GUIDES[game];
  const name = tg(`${game}.name`);
  const others = GAMES.filter((o) => o.id !== game);
  const icons = FEATURE_ICONS[game];
  const promises = [
    { icon: Users, color: "bg-pink", title: tl("promise1Title"), body: tl("promise1Body") },
    { icon: Clock, color: "bg-lilac", title: tl("promise2Title"), body: tl("promise2Body") },
    { icon: Smartphone, color: "bg-butter", title: tl("promise3Title"), body: tl("promise3Body") },
  ];

  const ctas = !g.live ? (
    <span className="btn h-14 px-7 text-xl opacity-60">{tp("soonCta")}</span>
  ) : solo ? (
    <>
      <Link href={`/play/${game}`} className="btn btn-primary h-14 px-7 text-xl">
        <Play className="size-5" strokeWidth={2.75} /> {tp("playNow")}
      </Link>
      <Link href={`/create?game=${game}`} className="btn h-14 px-7 text-xl">
        <Users className="size-5" strokeWidth={2.5} /> {tp("startRoom")}
      </Link>
    </>
  ) : (
    <Link href={`/create?game=${game}`} className="btn btn-primary h-14 px-7 text-xl">
      <Gift className="size-5" strokeWidth={2.5} /> {tp("createRoom")}
    </Link>
  );

  return (
    <div className="relative flex-1 overflow-x-clip">
      <SiteHeader />

      {/* hero */}
      <section className="relative">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-16 md:grid-cols-[1.1fr_1fr] md:px-8 md:pt-12 lg:pb-24">
          <div className="text-center md:text-left">
            <nav className="mb-4 flex justify-center gap-2 text-sm font-bold text-ink-soft md:justify-start" aria-label="Breadcrumb">
              <Link href="/#games" className="hover:underline">
                {tp("breadcrumbGames")}
              </Link>
              <span>/</span>
              <span className="text-ink">{name}</span>
            </nav>
            <Sticker tilt={-4} color={g.live ? `${g.tile}` : "bg-white"} className="text-lg">
              {g.live ? tg(`${game}.blurb`) : tp("soon")}
            </Sticker>
            <h1 className="mt-4 font-display text-6xl leading-[0.95] font-bold md:text-7xl lg:text-8xl">{name}</h1>
            <p className="mt-4 font-display text-2xl font-semibold md:text-3xl">{t(`${game}.tagline`)}</p>
            <p className="mx-auto mt-4 max-w-xl text-lg font-semibold text-ink-soft md:mx-0">{t(`${game}.about`)}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
              <span className="chip bg-white">
                <Users className="size-4" strokeWidth={2.5} /> {t(`${game}.players`)}
              </span>
              <span className="chip bg-white">
                <Clock className="size-4" strokeWidth={2.5} /> {t(`${game}.time`)}
              </span>
              <span className="chip bg-white">
                <Sparkles className="size-4" strokeWidth={2.5} /> {tp("free")}
              </span>
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">{ctas}</div>
          </div>
          {shots ? (
            <HeroPhones game={game} avatar={g.avatar} />
          ) : (
            <div className={`tile relative mx-auto flex aspect-square w-72 items-center justify-center md:w-96 ${g.tile}`}>
              <Avatar id={g.avatar} size={220} tile={false} bob />
              <Sticker className="absolute -top-4 -right-4 text-2xl" tilt={10} color="bg-white">
                {tp("soon")}
              </Sticker>
            </div>
          )}
        </div>
      </section>

      <AvatarParade />

      {/* why it's fun */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 lg:py-24">
        <Reveal className="mb-10 text-center">
          <p className="font-hand text-2xl text-orange">{tp("whyKicker")}</p>
          <h2 className="font-display text-4xl font-bold md:text-5xl">{tp("whyTitle")}</h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {icons.map((Icon, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div className="card lift h-full p-6">
                <span className={`mb-4 flex size-14 items-center justify-center rounded-2xl border-[3px] border-edge ${FEATURE_COLORS[i]}`}>
                  <Icon className="size-7" strokeWidth={2.5} />
                </span>
                <h3 className="font-display text-2xl font-semibold">{t(`${game}.features.${i + 1}.t`)}</h3>
                <p className="mt-1 font-semibold text-ink-soft">{t(`${game}.features.${i + 1}.b`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* real screens */}
      {shots && (
        <section className="mx-auto max-w-6xl px-4 md:px-8">
          <Reveal className="mb-6">
            <p className="font-hand text-2xl text-orange">{tp("galleryKicker")}</p>
            <h2 className="font-display text-4xl font-bold md:text-5xl">{tp("gallery")}</h2>
          </Reveal>
          <Gallery game={game} />
        </section>
      )}

      {/* how to play */}
      <section id="how-to" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 md:px-8 lg:py-24">
        <Reveal className="mb-10 text-center">
          <p className="font-hand text-2xl text-orange">{tp("howKicker")}</p>
          <h2 className="font-display text-4xl font-bold md:text-5xl">{tp("howTo")}</h2>
          {!g.live && <p className="mt-2 font-semibold text-ink-soft">{tp("soonBody")}</p>}
        </Reveal>
        <div className={shots ? "grid items-start gap-10 md:grid-cols-[minmax(0,24rem)_1fr]" : ""}>
          {shots && (
            <Reveal>
              <div className={`card p-4 ${g.tile}`}>
                <Tutorial game={game} />
              </div>
            </Reveal>
          )}
          <ol className={`grid gap-4 ${shots ? "" : "mx-auto max-w-2xl"}`}>
            {Array.from({ length: steps }, (_, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <li className="card lift relative flex gap-4 p-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] border-edge bg-orange font-display text-xl font-bold text-white shadow-pop-sm">{i + 1}</span>
                  <span>
                    <span className="block font-display text-xl font-bold">{t(`${game}.steps.${i + 1}.t`)}</span>
                    <span className="block font-semibold text-ink-soft">{t(`${game}.steps.${i + 1}.b`)}</span>
                  </span>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* better together (quick tools) */}
      {solo && g.live && (
        <section className="mx-auto max-w-6xl px-4 md:px-8">
          <Reveal>
            <div className="card relative grid items-center gap-8 overflow-hidden bg-sky p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
              <Doodle kind="sparkle" color="#fff" className="pr-float absolute top-6 right-8 size-10" />
              <div>
                <p className="font-hand text-2xl">{tp("roomKicker")}</p>
                <h2 className="font-display text-4xl font-bold md:text-5xl">{tp("roomTitle")}</h2>
                <p className="mt-2 text-lg font-semibold">{tp("roomBody")}</p>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {[
                    [QrCode, tp("room1")],
                    [Smartphone, tp("room2")],
                    [Tv, tp("room3")],
                    [Heart, tp("room4")],
                  ].map(([Icon, text], i) => {
                    const I = Icon as LucideIcon;
                    return (
                      <li key={i} className="flex items-center gap-2.5 rounded-2xl border-[3px] border-edge bg-white/80 p-3 font-bold">
                        <I className="size-5 shrink-0 text-blue" strokeWidth={2.5} /> {text as string}
                      </li>
                    );
                  })}
                </ul>
                <Link href={`/create?game=${game}`} className="btn btn-dark mt-6">
                  {tp("startRoom")} <ArrowRight className="size-5" strokeWidth={3} />
                </Link>
              </div>
              <div className="flex justify-center -space-x-4">
                {["fox", "panda", g.avatar, "bunny"].map((a, i) => (
                  <span key={a + i} style={{ rotate: `${(i - 1.5) * 8}deg`, translate: `0 ${i % 2 ? 14 : 0}px` }}>
                    <Avatar id={a} size={92} bob />
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* promises */}
      <section className="mx-auto max-w-6xl px-4 pt-16 md:px-8">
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
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8 lg:py-20">
        <Reveal>
          <div className="card relative overflow-hidden bg-orange p-8 text-center text-white md:p-14">
            <Doodle kind="burst" color="#fff" className="pr-spin-slow absolute -top-4 -left-4 size-24 opacity-60" />
            <Doodle kind="star" color="#ffd43b" className="pr-float absolute right-8 bottom-6 size-14" />
            <div className="mb-4 flex justify-center">
              <Avatar id={g.avatar} size={96} bob />
            </div>
            <h2 className="font-display text-4xl font-bold md:text-6xl">{tp("ctaTitle", { name })}</h2>
            <p className="mx-auto mt-2 max-w-md text-lg font-semibold text-white/90">{tp("ctaBody")}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 [&_.btn:not(.btn-primary)]:text-ink [&_.btn-primary]:bg-ink [&_.btn-primary]:text-white">{ctas}</div>
          </div>
        </Reveal>
      </section>

      {/* more games */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
        <h2 className="mb-6 font-display text-3xl font-bold md:text-4xl">{g.live ? tp("more") : tp("tryLive")}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
          {(g.live ? others : others.filter((o) => o.live)).map((o, i) => (
            <Reveal key={o.id} delay={(i % 4) * 0.06}>
              <Link href={`/games/${o.id}`} className={`tile lift relative flex h-full flex-col p-3 md:p-4 ${o.tile}`}>
                {!o.live && (
                  <Sticker className="absolute -top-3 -right-2 z-10 text-sm" tilt={6} color="bg-white">
                    {tp("soon")}
                  </Sticker>
                )}
                <div className="flex justify-center py-2">
                  <Avatar id={o.avatar} size={84} tile={false} className={o.live ? "" : "grayscale-[35%]"} />
                </div>
                <p className="text-xs font-bold text-ink-soft md:text-sm">{tg(`${o.id}.blurb`)}</p>
                <p className="font-display text-lg leading-tight font-semibold md:text-xl">{tg(`${o.id}.name`)}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
