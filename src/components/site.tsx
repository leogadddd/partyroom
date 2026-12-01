"use client";

import { motion } from "framer-motion";
import { Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { ThemeToggle } from "@/components/ThemeToggle";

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
  const t = useTranslations("home");
  const tc = useTranslations("common");
  return (
    <footer className="border-t-[3px] border-edge bg-cream-deep">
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
