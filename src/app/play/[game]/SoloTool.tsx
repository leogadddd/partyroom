"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ToolControls } from "@/components/tools/ToolControls";
import { ToolStage } from "@/components/tools/ToolStage";
import { Phone, TopBar } from "@/components/ui";
import { cleanInput, cryptoRand, defaultInput, play, ToolError, type ToolId, type ToolInput, type ToolPlay } from "@/lib/tools";

const rand = cryptoRand((a) => crypto.getRandomValues(a));

/** Solo: the tool on this phone, no room. "Play with friends" turns it into one. */
export function SoloTool({ game }: { game: ToolId }) {
  const t = useTranslations("tools");
  const tg = useTranslations("games");
  const te = useTranslations("errors");
  const [input, setInput] = useState<ToolInput>(() => defaultInput(game));
  const [last, setLast] = useState<ToolPlay | null>(null);
  const [error, setError] = useState<string | null>(null);

  function go() {
    try {
      const result = play(cleanInput(input), rand);
      setError(null);
      setLast((p) => ({ result, by: "me", at: new Date().toISOString(), seq: (p?.seq ?? 0) + 1 }));
    } catch (e) {
      if (e instanceof ToolError) setError(e.message);
      else throw e;
    }
  }

  return (
    <Phone size="md" className="pr-enter">
      <TopBar back="/" title={tg(`${game}.name`)} />
      <div className="md:grid md:grid-cols-[1.2fr_1fr] md:items-start md:gap-8">
        <section className="card overflow-hidden bg-cream-deep p-4">
          <ToolStage play={last} />
        </section>
        <div className="mt-5 md:mt-0">
          <ToolControls input={input} setInput={setInput} onPlay={go} />
          {error && <p className="mt-2 font-bold text-cherry">{te.has(error) ? te(error) : te("generic")}</p>}
          <p className="mt-3 text-center text-sm font-semibold text-ink-soft">{t("soloNote")}</p>
          <Link href={`/create?game=${game}`} className="card lift mt-6 flex items-center gap-3 bg-mint p-4">
            <Users className="size-8 shrink-0" strokeWidth={2.5} />
            <span>
              <span className="block font-display text-xl font-bold">{t("playWithFriends")}</span>
              <span className="block text-sm font-semibold text-ink-soft">{t("playWithFriendsHint")}</span>
            </span>
          </Link>
        </div>
      </div>
    </Phone>
  );
}
