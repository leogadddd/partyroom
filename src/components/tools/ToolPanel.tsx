"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ToolControls } from "@/components/tools/ToolControls";
import { ToolStage } from "@/components/tools/ToolStage";
import { api } from "@/lib/client/api";
import { defaultInput, type ToolId, type ToolInput, type ToolPlay, type ToolResult } from "@/lib/tools";

/** Start the controls from the room's last play, so everyone's options match what they just saw. */
function inputFrom(tool: ToolId, last: ToolResult | undefined, names: string[]): ToolInput {
  if (last?.tool === "dice") return { tool: "dice", sides: last.sides, count: last.rolls.length };
  if (last?.tool === "picker")
    return last.mode === "pick" ? { tool: "picker", mode: "pick", names: last.pool, count: last.picked.length } : { tool: "picker", mode: "teams", names: last.teams.flat(), count: last.teams.length };
  if (last?.tool === "wheel") return { tool: "wheel", slices: last.slices };
  return defaultInput(tool, names);
}

/**
 * A quick tool inside a room: the shared stage plus controls. Plays go through
 * the server (it picks the random result); everyone else gets it on the next ping.
 */
export function ToolPanel({
  tool,
  play,
  players,
  playUrl,
  onPlayed,
  big = false,
}: {
  tool: ToolId;
  play: ToolPlay | null;
  players: { id: string; name: string }[];
  playUrl: string;
  onPlayed: (p: ToolPlay) => void;
  big?: boolean;
}) {
  const t = useTranslations("tools");
  const te = useTranslations("errors");
  const [input, setInput] = useState<ToolInput>(() => inputFrom(tool, play?.result, players.map((p) => p.name)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    const body = { ...input, ...(input.tool === "picker" ? { names: input.names.filter((n) => n.trim()) } : input.tool === "wheel" ? { slices: input.slices.filter((n) => n.trim()) } : {}) };
    const res = await api<ToolPlay>(playUrl, { method: "POST", body });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onPlayed(res.data);
  }

  const who = (by: string) => (by === "host" ? t("host") : (players.find((p) => p.id === by)?.name ?? null));

  return (
    <div className="md:grid md:grid-cols-[1.2fr_1fr] md:items-start md:gap-6">
      <section className="card overflow-hidden bg-cream-deep p-4">
        <ToolStage play={play} who={who} big={big} />
      </section>
      <div className="mt-5 md:mt-0">
        <ToolControls input={input} setInput={setInput} onPlay={go} busy={busy} />
        {error && <p className="mt-2 font-bold text-cherry">{te.has(error) ? te(error) : te("generic")}</p>}
        <p className="mt-3 text-center text-sm font-semibold text-ink-soft">{t("anyoneCanPlay")}</p>
      </div>
    </div>
  );
}
