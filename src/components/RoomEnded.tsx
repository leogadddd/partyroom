"use client";

import { Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Avatar } from "@/components/avatars";
import { Doodle, FloatingDoodles, Phone, Sticker, TopBar } from "@/components/ui";

/** Friendly page for expired rooms (and, with kind="missing", unknown links). */
export function RoomEnded({ kind = "ended" }: { kind?: "ended" | "missing" }) {
  const t = useTranslations(kind === "ended" ? "ended" : "notFound");
  const te = useTranslations("ended");
  return (
    <Phone className="relative">
      <FloatingDoodles />
      <TopBar />
      <section className="card relative mt-8 overflow-hidden bg-sky p-6 text-center">
        <Doodle kind="sparkle" color="#fff" className="absolute top-5 left-6 size-7" />
        <Doodle kind="star" color="#ffd43b" className="absolute right-5 bottom-24 size-10 -rotate-12" />
        <div className="mx-auto w-fit">
          {kind === "ended" ? (
            <Avatar id="snowman" size={140} bob />
          ) : (
            <span className="flex size-32 items-center justify-center rounded-[32px] border-[3px] border-ink bg-white">
              <SearchX className="size-16" strokeWidth={2} />
            </span>
          )}
        </div>
        <h1 className="mt-5 font-display text-4xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-lg font-semibold">{t("body")}</p>
        {kind === "ended" && (
          <div className="mt-4">
            <Sticker tilt={-3} color="bg-white">
              {te("thanks")}
            </Sticker>
          </div>
        )}
      </section>
      <Link href="/create" className="btn btn-primary mt-6 h-16 w-full text-xl">
        <Plus className="size-6" strokeWidth={3} /> {te("create")}
      </Link>
      <Link href="/" className="btn mt-3 w-full">
        {te("home")}
      </Link>
    </Phone>
  );
}

export function Loading() {
  const t = useTranslations("common");
  return (
    <Phone>
      <TopBar />
      <div className="mt-24 flex flex-col items-center gap-3" role="status">
        <span className="size-10 animate-spin rounded-full border-4 border-ink border-t-orange" />
        <p className="font-display text-lg font-semibold">{t("loading")}</p>
      </div>
    </Phone>
  );
}
