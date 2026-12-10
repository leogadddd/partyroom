"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GAMES } from "@/lib/games";

/** The website chrome shared by the home page and the game pages. */

/** Fades a section up as it scrolls into view. */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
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

export function SiteHeader() {
  const tl = useTranslations("landing");
  const tc = useTranslations("common");
  return (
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
          {/* Absolute, so they work from any page. */}
          <Link href="/#how" className="hidden rounded-xl px-3 py-2 font-display font-semibold hover:bg-white md:block">
            {tl("navHow")}
          </Link>
          <Link href="/#games" className="hidden rounded-xl px-3 py-2 font-display font-semibold hover:bg-white md:block">
            {tl("navGames")}
          </Link>
          <ThemeToggle className="size-11" />
          <Link href="/join" className="btn btn-sm hidden sm:inline-flex">
            {tl("navJoin")}
          </Link>
          <Link href="/create" className="btn btn-sm btn-primary">
            <Plus className="size-4" strokeWidth={3} /> {tl("navCreate")}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const t = useTranslations("footer");
  const tc = useTranslations("common");
  const tg = useTranslations("games");
  const link = "text-sm font-semibold text-ink-soft transition-colors hover:text-ink sm:text-base";
  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    { title: t("games"), links: GAMES.filter((g) => g.live).map((g) => ({ href: `/games/${g.id}`, label: tg(`${g.id}.name`) })) },
    {
      title: t("party"),
      links: [
        { href: "/create", label: t("create") },
        { href: "/join", label: t("join") },
        { href: "/#how", label: t("how") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/terms", label: t("terms") },
        { href: "/privacy", label: t("privacy") },
      ],
    },
  ];
  return (
    <footer className="relative border-t-[3px] border-edge bg-cream-deep">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-x-4 gap-y-10 px-4 pt-12 pb-8 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-x-10 md:px-8">
        <div className="col-span-3 max-w-xs md:col-span-1">
          <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
            <Avatar id="santa" size={40} alive={false} />
            {tc("brand")}
            <span className="-ml-2 text-orange">.</span>
          </Link>
          <p className="mt-3 font-semibold text-ink-soft">{t("tagline")}</p>
          <Link href="/create" className="btn btn-sm btn-primary mt-5">
            <Plus className="size-4" strokeWidth={3} /> {t("create")}
          </Link>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="min-w-0">
            <p className="label">{col.title}</p>
            <ul className="mt-2 space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={link}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t-2 border-dashed border-edge/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-sm font-semibold text-ink-soft sm:flex-row md:px-8">
          <p>{t("rights")}</p>
          <p className="font-hand text-lg">{t("made")}</p>
        </div>
      </div>
    </footer>
  );
}

/** The tilted strip of every avatar sliding past. */
export function AvatarParade() {
  return (
    <div className="-rotate-1 overflow-hidden border-y-[3px] border-edge bg-ink py-3 dark:bg-[#0a0a0a]" aria-hidden>
      {/* Own GPU layer and no blinking inside, so sliding it never repaints. */}
      <div className="pr-marquee flex w-max gap-3 will-change-transform [contain:paint]" style={{ ["--d" as string]: "50s" }}>
        {[...AVATAR_IDS, ...AVATAR_IDS].map((id, i) => (
          <Avatar key={i} id={id} size={56} alive={false} />
        ))}
      </div>
    </div>
  );
}
