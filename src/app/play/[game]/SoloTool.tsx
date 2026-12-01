"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TutorialButton } from "@/components/Tutorial";
import { ToolControls } from "@/components/tools/ToolControls";
import { ToolScreen } from "@/components/tools/ToolScreen";
import { ToolStage } from "@/components/tools/ToolStage";
import { TopBar } from "@/components/ui";
import { cleanInput, cryptoRand, defaultInput, play, ToolError, type ToolId, type ToolInput, type ToolPlay } from "@/lib/tools";

const rand = cryptoRand((a) => crypto.getRandomValues(a));

/** Solo: the tool on this phone, no room. One screen, no scrolling. "Play with friends" turns it into a room. */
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
    <ToolScreen
      top={<TopBar back={`/games/${game}`} title={tg(`${game}.name`)} right={<TutorialButton game={game} />} />}
      stage={<ToolStage tool={game} play={last} />}
      controls={
        <>
          <ToolControls input={input} setInput={setInput} onPlay={go} />
          {error && <p className="mt-2 text-center font-bold text-cherry">{te.has(error) ? te(error) : te("generic")}</p>}
          <Link href={`/create?game=${game}`} className="mt-3 flex items-center justify-center gap-2 rounded-2xl border-[3px] border-dashed border-edge/50 px-3 py-2.5 font-display font-semibold">
            <Users className="size-5" strokeWidth={2.5} /> {t("playWithFriends")}
          </Link>
        </>
      }
    />
  );
}
