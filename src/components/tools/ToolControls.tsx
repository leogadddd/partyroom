"use client";

import { Minus, Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Spinner } from "@/components/PartyLoader";
import { Sheet } from "@/components/ui";
import { DIE_SIDES, LIMITS, type ToolInput } from "@/lib/tools";

/**
 * Options for a tool plus the big go button, kept to a fixed, small height so
 * each tool fits on one screen. Long lists (names, slices) edit in a sheet.
 */
export function ToolControls({ input, setInput, onPlay, busy = false }: { input: ToolInput; setInput: (i: ToolInput) => void; onPlay: () => void; busy?: boolean }) {
  const t = useTranslations("tools");
  const [editing, setEditing] = useState(false);
  const list = input.tool === "picker" ? input.names : input.tool === "wheel" ? input.slices : [];
  const filled = list.filter((n) => n.trim()).length;
  const canPlay = input.tool === "picker" || input.tool === "wheel" ? filled >= 2 : true;
  const setList = (v: string[]) => {
    if (input.tool === "picker") setInput({ ...input, names: v });
    else if (input.tool === "wheel") setInput({ ...input, slices: v });
  };

  return (
    <div className="space-y-3">
      {input.tool === "dice" && (
        <>
          <Segmented
            options={DIE_SIDES.map((d) => ({ value: d, label: `d${d}` }))}
            value={input.sides}
            onChange={(sides) => setInput({ ...input, sides })}
            label={t("dieType")}
          />
          <Stepper label={t("howManyDice")} value={input.count} min={1} max={LIMITS.dice} onChange={(count) => setInput({ ...input, count })} />
        </>
      )}

      {input.tool === "picker" && (
        <>
          <Segmented
            options={[
              { value: "pick" as const, label: t("modePick") },
              { value: "teams" as const, label: t("modeTeams") },
            ]}
            value={input.mode}
            onChange={(mode) => setInput({ ...input, mode, count: mode === "teams" ? 2 : 1 })}
            label={t("mode")}
          />
          <div className="flex items-center gap-2">
            <EditListButton label={t("names")} count={filled} onClick={() => setEditing(true)} />
            <Stepper
              compact
              hideLabel
              label={input.mode === "pick" ? t("howManyPick") : t("howManyTeams")}
              value={input.count}
              min={input.mode === "pick" ? 1 : 2}
              max={Math.max(input.mode === "pick" ? 1 : 2, input.mode === "pick" ? filled : Math.min(LIMITS.teams, filled))}
              onChange={(count) => setInput({ ...input, count })}
            />
          </div>
        </>
      )}

      {input.tool === "wheel" && <EditListButton label={t("slices")} count={filled} onClick={() => setEditing(true)} wide />}

      <button type="button" className="btn btn-primary h-16 w-full text-2xl" disabled={!canPlay || busy} onClick={onPlay}>
        {busy ? <Spinner className="size-6" /> : null} {t(`go.${input.tool}`)}
      </button>

      {(input.tool === "picker" || input.tool === "wheel") && (
        <Sheet open={editing} onClose={() => setEditing(false)} title={input.tool === "picker" ? t("names") : t("slices")}>
          <ListEditor value={list} onChange={setList} max={input.tool === "picker" ? LIMITS.entries : LIMITS.slices} />
          <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setEditing(false)}>
            {t("done")}
          </button>
        </Sheet>
      )}
    </div>
  );
}

function Segmented<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex gap-1 rounded-2xl border-[3px] border-edge bg-white p-1" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-10 min-w-0 flex-1 rounded-xl px-2 font-display font-semibold whitespace-nowrap transition-colors ${value === o.value ? "bg-ink text-cream" : "hover:bg-cream-deep"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  compact = false,
  hideLabel = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  compact?: boolean;
  /** Keep the label for screen readers only, when the row is tight. */
  hideLabel?: boolean;
}) {
  const v = Math.min(Math.max(value, min), max);
  return (
    <div className={`flex items-center justify-between gap-2 rounded-2xl border-[3px] border-edge bg-white px-3 py-1.5 ${compact ? "shrink-0" : ""}`}>
      <span className={hideLabel ? "sr-only" : `font-display font-semibold whitespace-nowrap ${compact ? "text-sm" : "text-lg"}`}>{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className="icon-btn size-9" disabled={v <= min} onClick={() => onChange(v - 1)} aria-label={`${label} −`}>
          <Minus className="size-4" strokeWidth={3} />
        </button>
        <span className="w-7 text-center font-display text-xl font-bold">{v}</span>
        <button type="button" className="icon-btn size-9" disabled={v >= max} onClick={() => onChange(v + 1)} aria-label={`${label} +`}>
          <Plus className="size-4" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}

function EditListButton({ label, count, onClick, wide = false }: { label: string; count: number; onClick: () => void; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`flex h-[3.4rem] min-w-0 items-center gap-2 rounded-2xl border-[3px] border-edge bg-white px-3 text-left ${wide ? "w-full" : "flex-1"}`}>
      <Pencil className="size-4 shrink-0" strokeWidth={2.75} />
      <span className="min-w-0 flex-1 truncate font-display font-semibold">{label}</span>
      <span className="chip shrink-0 bg-butter px-2 py-0">{count}</span>
    </button>
  );
}

/** One per line. Kept as raw lines while typing; blanks are dropped when played. */
function ListEditor({ value, onChange, max }: { value: string[]; onChange: (v: string[]) => void; max: number }) {
  const t = useTranslations("tools");
  const filled = value.filter((v) => v.trim()).length;
  return (
    <div>
      <p className="mb-1 text-right text-xs font-bold text-ink-soft">{t("count", { count: filled, max })}</p>
      <textarea
        className="input h-64 resize-none py-3 text-lg"
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n").slice(0, max))}
        placeholder={t("onePerLine")}
        autoFocus
      />
      <p className="mt-1 text-sm font-semibold text-ink-soft">{t("onePerLine")}</p>
    </div>
  );
}
