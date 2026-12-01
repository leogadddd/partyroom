"use client";

import { Check, ExternalLink, Gift, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Spinner } from "@/components/PartyLoader";
import { formatDue } from "@/components/santa/HostSetup";
import { api } from "@/lib/client/api";
import { isWishUrl, LIMITS } from "@/lib/santa";
import type { WishItem } from "@/lib/types";

const SLOT_BG = ["bg-pink", "bg-sky", "bg-mint"];

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Read-only list, used for the match's wishlist and for your own once locked. */
export function WishlistView({ items }: { items: WishItem[] }) {
  return (
    <ol className="space-y-3">
      {items.map((it, i) => (
        <li key={i} className={`tile flex gap-3 p-3 ${SLOT_BG[i % 3]}`}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-white font-display text-lg font-bold">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight font-semibold break-words">{it.title}</p>
            {it.note && <p className="mt-0.5 text-sm font-semibold break-words text-ink-soft">{it.note}</p>}
            {it.url && (
              <a
                href={it.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex max-w-full items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-2"
              >
                <span className="truncate">{host(it.url)}</span> <ExternalLink className="size-3.5 shrink-0" />
              </a>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The match's wishlist on the reveal, or a friendly empty state with the due date. */
export function MatchWishlist({ name, items, due, hidden }: { name: string; items: WishItem[] | null; due?: string | null; hidden: boolean }) {
  const t = useTranslations("wishlist");
  if (items && items.length) return <WishlistView items={items} />;
  return (
    <div className="rounded-2xl border-[3px] border-dashed border-edge/50 bg-white/60 p-5 text-center">
      <Gift className="mx-auto size-10 text-ink-soft" />
      <p className="mt-2 font-display text-lg font-semibold">{hidden ? t("emptyHidden") : t("empty", { name })}</p>
      <p className="font-semibold text-ink-soft">{due ? t("emptyDue", { date: formatDue(due) }) : t("emptyNoDue")}</p>
    </div>
  );
}

const pad = (items: WishItem[]) => [0, 1, 2].map((i) => items[i] ?? { title: "", url: null, note: null });

/** Your own wishlist: three slots, saved together. Read-only after the host's due date. */
export function WishlistEditor({
  token,
  initial,
  locked,
  due,
  onSaved,
}: {
  token: string;
  initial: WishItem[];
  locked: boolean;
  due?: string | null;
  onSaved: (items: WishItem[]) => void;
}) {
  const t = useTranslations("wishlist");
  const te = useTranslations("errors");
  const [items, setItems] = useState<WishItem[]>(() => pad(initial));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (locked) {
    return (
      <div>
        <p className="mb-3 flex items-center gap-2 rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-bold text-ink-soft">
          <Lock className="size-4 shrink-0" /> {t("locked", { date: due ? formatDue(due) : "" })}
        </p>
        {initial.length ? <WishlistView items={initial} /> : <p className="font-semibold text-ink-soft">{t("nothing")}</p>}
      </div>
    );
  }

  const set = (i: number, patch: Partial<WishItem>) => {
    setSaved(false);
    setDirty(true);
    setError(null);
    setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  };
  const filled = items.filter((i) => i.title.trim()).length;
  const badUrl = (it: WishItem) => !isWishUrl((it.url ?? "").trim());
  const needsTitle = (it: WishItem) => !it.title.trim() && !!((it.url ?? "").trim() || (it.note ?? "").trim());
  const valid = items.every((it) => !badUrl(it) && !needsTitle(it));

  async function save() {
    setBusy(true);
    setError(null);
    const body = { items: items.map((it) => ({ title: it.title, url: it.url?.trim() || null, note: it.note?.trim() || null })) };
    const res = await api<{ items: WishItem[] }>(`/api/p/${token}/wishlist`, { method: "PUT", body });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setItems(pad(res.data.items));
    setSaved(true);
    setDirty(false);
    onSaved(res.data.items);
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) save();
      }}
    >
      {items.map((it, i) => (
        <fieldset key={i} className={`tile p-3 ${SLOT_BG[i]}`}>
          <legend className="sr-only">{t("wish", { n: i + 1 })}</legend>
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-white font-display text-lg font-bold">{i + 1}</span>
            <input
              className="input h-12 text-base"
              placeholder={t(`placeholder${i + 1}` as "placeholder1")}
              maxLength={LIMITS.wishTitle}
              value={it.title}
              onChange={(e) => set(i, { title: e.target.value })}
              aria-label={t("titleLabel", { n: i + 1 })}
            />
          </div>
          {needsTitle(it) && <p className="mt-1 pl-11 text-xs font-bold text-cherry">{t("needTitle")}</p>}
          <div className="mt-2 grid gap-2 pl-11">
            <input
              className={`input h-10 rounded-xl text-sm shadow-none ${badUrl(it) ? "ring-4 ring-cherry/50" : ""}`}
              placeholder={t("linkPlaceholder")}
              inputMode="url"
              autoComplete="off"
              maxLength={LIMITS.wishUrl}
              value={it.url ?? ""}
              onChange={(e) => set(i, { url: e.target.value })}
              aria-label={t("linkLabel", { n: i + 1 })}
              aria-invalid={badUrl(it)}
            />
            {badUrl(it) && <p className="text-xs font-bold text-cherry">{t("badUrl")}</p>}
            <input
              className="input h-10 rounded-xl text-sm shadow-none"
              placeholder={t("notePlaceholder")}
              maxLength={LIMITS.wishNote}
              value={it.note ?? ""}
              onChange={(e) => set(i, { note: e.target.value })}
              aria-label={t("noteLabel", { n: i + 1 })}
            />
          </div>
        </fieldset>
      ))}
      {error && <p className="rounded-2xl border-[3px] border-edge bg-cherry p-3 text-sm font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink-soft">
          {t("filled", { count: filled })}
          {due ? ` · ${t("until", { date: formatDue(due) })}` : ""}
          {dirty && <span className="ml-2 text-orange">• {t("unsaved")}</span>}
        </p>
        <button className="btn btn-sm btn-dark" disabled={!valid || busy || (!dirty && !saved)}>
          {busy ? <Spinner className="size-4" /> : saved ? <Check className="size-4" strokeWidth={3} /> : null}
          {busy ? t("saving") : saved && !dirty ? t("saved") : t("save")}
        </button>
      </div>
    </form>
  );
}
