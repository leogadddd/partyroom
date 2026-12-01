"use client";

import { Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { PartyLoader } from "@/components/PartyLoader";
import { Doodle, Phone, Sticker, TopBar } from "@/components/ui";

/** Friendly page for expired rooms (and, with kind="missing", unknown links). */
export function RoomEnded({ kind = "ended" }: { kind?: "ended" | "missing" }) {
  const t = useTranslations(kind === "ended" ? "ended" : "notFound");
  const te = useTranslations("ended");
  return (
    <Phone fit className="relative">
      <TopBar />
      <section className="card relative my-auto overflow-hidden bg-sky p-5 text-center">
        <Doodle kind="sparkle" color="#fff" className="absolute top-5 left-6 size-7" />
        <Doodle kind="star" color="#ffd43b" className="absolute right-5 bottom-24 size-10 -rotate-12" />
        <div className="mx-auto w-fit">
          {kind === "ended" ? (
            <Avatar id="snowman" size={112} bob />
          ) : (
            <span className="flex size-28 items-center justify-center rounded-[32px] border-[3px] border-edge bg-white">
              <SearchX className="size-16" strokeWidth={2} />
            </span>
          )}
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 font-semibold">{t("body")}</p>
        {kind === "ended" && (
          <div className="mt-4">
            <Sticker tilt={-3} color="bg-white">
              {te("thanks")}
            </Sticker>
          </div>
        )}
      </section>
      <Link href="/create" className="btn btn-primary mt-4 h-14 w-full shrink-0 text-xl">
        <Plus className="size-6" strokeWidth={3} /> {te("create")}
      </Link>
      <Link href="/" className="btn mt-3 w-full shrink-0">
        {te("home")}
      </Link>
    </Phone>
  );
}

/** Same width as the page it stands in for, so the header doesn't jump when content arrives. */
export function Loading({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  // Most screens load in well under half a second: only show the loader if it's
  // actually slow, so a quick load never flashes a full-screen spinner.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 350);
    return () => clearTimeout(t);
  }, []);
  return (
    <Phone size={size} className="flex flex-col">
      <TopBar />
      {slow && <PartyLoader />}
    </Phone>
  );
}
