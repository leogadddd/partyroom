"use client";

import { ExternalLink, Lock } from "lucide-react";
import { useState } from "react";
import type { WishItem } from "@/lib/mock";

const isHttp = (u: string) => !u || /^https?:\/\/\S+\.\S+/i.test(u);
const SLOT_BG = ["bg-pink", "bg-sky", "bg-mint"];

/** Read-only view, used for the match's wishlist and for a locked own wishlist. */
export function WishlistView({ items }: { items: WishItem[] }) {
  return (
    <ol className="space-y-3">
      {items.map((it, i) =>
        it.title ? (
          <li key={i} className={`tile flex gap-3 p-3 ${SLOT_BG[i]}`}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-white font-display text-lg font-bold">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight font-semibold">{it.title}</p>
              {it.note && <p className="mt-0.5 text-sm font-semibold text-ink-soft">{it.note}</p>}
              {it.url && (
                <a href={it.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-sm font-bold text-blue underline decoration-2 underline-offset-2">
                  {new URL(it.url).hostname} <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
          </li>
        ) : null,
      )}
    </ol>
  );
}

export function WishlistEditor({ initial, locked, due }: { initial: WishItem[]; locked?: boolean; due?: string }) {
  const [items, setItems] = useState<WishItem[]>(initial);
  const [saved, setSaved] = useState(false);
  const filled = items.filter((i) => i.title.trim()).length;
  const set = (i: number, patch: Partial<WishItem>) => {
    setSaved(false);
    setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  };

  if (locked) {
    return (
      <div>
        <p className="mb-3 flex items-center gap-2 rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-bold text-ink-soft">
          <Lock className="size-4" /> Wishlists locked{due ? ` on ${new Date(due).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}. Your Santa is shopping!
        </p>
        <WishlistView items={items} />
      </div>
    );
  }

  const valid = items.every((i) => isHttp(i.url ?? ""));

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <fieldset key={i} className={`tile p-3 ${SLOT_BG[i]}`}>
          <legend className="sr-only">Wish {i + 1}</legend>
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-white font-display text-lg font-bold">{i + 1}</span>
            <input className="input h-12 text-base" placeholder={["Something cozy…", "Something fun…", "Something surprising…"][i]} maxLength={60} value={it.title} onChange={(e) => set(i, { title: e.target.value })} aria-label={`Wish ${i + 1} title`} />
          </div>
          <div className="mt-2 grid gap-2 pl-11">
            <input
              className={`input h-10 rounded-xl text-sm shadow-none ${isHttp(it.url ?? "") ? "" : "ring-4 ring-cherry/50"}`}
              placeholder="Link (optional) https://…"
              inputMode="url"
              value={it.url ?? ""}
              onChange={(e) => set(i, { url: e.target.value })}
              aria-label={`Wish ${i + 1} link`}
            />
            {!isHttp(it.url ?? "") && <p className="text-xs font-bold text-cherry">Links need to start with http:// or https://</p>}
            <input className="input h-10 rounded-xl text-sm shadow-none" placeholder="Note: size, color… (optional)" maxLength={140} value={it.note ?? ""} onChange={(e) => set(i, { note: e.target.value })} aria-label={`Wish ${i + 1} note`} />
          </div>
        </fieldset>
      ))}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink-soft">{filled}/3 filled{due ? ` · editable until ${new Date(due).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</p>
        <button className="btn btn-sm btn-dark" disabled={!valid} onClick={() => setSaved(true)}>
          {saved ? "Saved!" : "Save wishlist"}
        </button>
      </div>
    </div>
  );
}
