"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ToolControls } from "@/components/tools/ToolControls";
import { ToolScreen } from "@/components/tools/ToolScreen";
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
  top,
  bottom,
}: {
  tool: ToolId;
  play: ToolPlay | null;
  players: { id: string; name: string }[];
  playUrl: string;
  onPlayed: (p: ToolPlay) => void;
  /** Header and footer rows of the one-screen frame. */
  top: React.ReactNode;
  bottom?: React.ReactNode;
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
    <ToolScreen
      top={top}
      bottom={bottom}
      stage={<ToolStage tool={tool} play={play} who={who} />}
      controls={
        <>
          <ToolControls input={input} setInput={setInput} onPlay={go} busy={busy} />
          {error && <p className="mt-2 text-center font-bold text-cherry">{te.has(error) ? te(error) : te("generic")}</p>}
        </>
      }
    />
  );
}
