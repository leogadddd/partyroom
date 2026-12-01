"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Spinner } from "@/components/PartyLoader";
import { DIE_SIDES, LIMITS, type ToolInput } from "@/lib/tools";

/** Options for a tool plus the big go button. The same controls drive solo play and rooms. */
export function ToolControls({ input, setInput, onPlay, busy = false }: { input: ToolInput; setInput: (i: ToolInput) => void; onPlay: () => void; busy?: boolean }) {
  const t = useTranslations("tools");
  const lines = (s: string) => s.split("\n");
  const canPlay =
    input.tool === "picker"
      ? input.names.filter((n) => n.trim()).length >= 2
      : input.tool === "wheel"
        ? input.slices.filter((n) => n.trim()).length >= 2
        : true;

  return (
    <div className="space-y-4">
      {input.tool === "dice" && (
        <div className="card space-y-3 p-4">
          <div>
            <p className="label">{t("dieType")}</p>
            <div className="flex flex-wrap gap-2" role="radiogroup">
              {DIE_SIDES.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={input.sides === d}
                  onClick={() => setInput({ ...input, sides: d })}
                  className={`btn btn-sm min-w-14 ${input.sides === d ? "btn-dark" : ""}`}
                >
                  d{d}
                </button>
              ))}
            </div>
          </div>
          <Stepper label={t("howManyDice")} value={input.count} min={1} max={LIMITS.dice} onChange={(count) => setInput({ ...input, count })} />
        </div>
      )}

      {input.tool === "picker" && (
        <div className="card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {(["pick", "teams"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={input.mode === m}
                onClick={() => setInput({ ...input, mode: m, count: m === "teams" ? 2 : 1 })}
                className={`btn btn-sm ${input.mode === m ? "btn-dark" : ""}`}
              >
                {t(m === "pick" ? "modePick" : "modeTeams")}
              </button>
            ))}
          </div>
          <Names label={t("names")} value={input.names} onChange={(names) => setInput({ ...input, names })} max={LIMITS.entries} lines={lines} />
          <Stepper
            label={input.mode === "pick" ? t("howManyPick") : t("howManyTeams")}
            value={input.count}
            min={input.mode === "pick" ? 1 : 2}
            max={Math.max(input.mode === "pick" ? 1 : 2, input.mode === "pick" ? input.names.filter(Boolean).length : Math.min(LIMITS.teams, input.names.filter(Boolean).length))}
            onChange={(count) => setInput({ ...input, count })}
          />
        </div>
      )}

      {input.tool === "wheel" && (
        <div className="card p-4">
          <Names label={t("slices")} value={input.slices} onChange={(slices) => setInput({ ...input, slices })} max={LIMITS.slices} lines={lines} />
        </div>
      )}

      <button type="button" className="btn btn-primary h-16 w-full text-2xl" disabled={!canPlay || busy} onClick={onPlay}>
        {busy ? <Spinner className="size-6" /> : null} {t(`go.${input.tool}`)}
      </button>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const v = Math.min(Math.max(value, min), max);
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="font-display text-lg font-semibold">{label}</p>
      <div className="flex items-center gap-2">
        <button type="button" className="icon-btn size-10" disabled={v <= min} onClick={() => onChange(v - 1)} aria-label={`${label} −`}>
          <Minus className="size-4" strokeWidth={3} />
        </button>
        <span className="w-8 text-center font-display text-2xl font-bold">{v}</span>
        <button type="button" className="icon-btn size-10" disabled={v >= max} onClick={() => onChange(v + 1)} aria-label={`${label} +`}>
          <Plus className="size-4" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}

/** One name per line. Kept as raw lines while typing; blanks are dropped when played. */
function Names({ label, value, onChange, max, lines }: { label: string; value: string[]; onChange: (v: string[]) => void; max: number; lines: (s: string) => string[] }) {
  const t = useTranslations("tools");
  const filled = value.filter((v) => v.trim()).length;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label className="label">{label}</label>
        <span className="text-xs font-bold text-ink-soft">{t("count", { count: filled, max })}</span>
      </div>
      <textarea
        className="input h-36 resize-none py-3 text-base"
        value={value.join("\n")}
        onChange={(e) => onChange(lines(e.target.value).slice(0, max))}
        placeholder={t("onePerLine")}
        aria-label={label}
      />
    </div>
  );
}
