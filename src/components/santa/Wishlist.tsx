"use client";

import { Check, ExternalLink, Gift, Link2, Lock, Plus, StickyNote } from "lucide-react";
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
                className="mt-2 inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border-2 border-edge bg-white px-3 text-sm font-bold hover:bg-cream"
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
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) save();
      }}
    >
      <ol className="space-y-2.5">
        {items.map((it, i) => (
          <WishRow key={i} n={i + 1} item={it} bg={SLOT_BG[i]} badUrl={badUrl(it)} needsTitle={needsTitle(it)} onChange={(patch) => set(i, patch)} />
        ))}
      </ol>
      {error && <p className="mt-3 rounded-2xl border-[3px] border-edge bg-cherry p-3 text-sm font-bold text-white">{te.has(error) ? te(error) : te("generic")}</p>}

      {/* Pinned to the bottom of the scroll area, so Save is always in reach. */}
      <div className="sticky bottom-0 z-10 -mx-1 mt-3 flex items-center justify-between gap-3 rounded-2xl border-[3px] border-edge bg-cream px-3 py-2 shadow-pop-sm">
        <div className="min-w-0 text-sm leading-tight font-bold">
          <p className="flex items-center gap-1.5">
            {[0, 1, 2].map((n) => (
              <span key={n} className={`size-2.5 rounded-full border-2 border-edge ${n < filled ? "bg-orange" : "bg-white"}`} />
            ))}
            <span className="ml-1">{t("filled", { count: filled })}</span>
          </p>
          <p className={`truncate text-xs ${dirty ? "text-orange" : "text-ink-soft"}`}>
            {dirty ? t("unsaved") : due ? t("until", { date: formatDue(due) }) : saved ? t("saved") : t("autoNote")}
          </p>
        </div>
        <button className="btn btn-sm btn-dark shrink-0" disabled={!valid || busy || !dirty}>
          {busy ? <Spinner className="size-4" /> : saved && !dirty ? <Check className="size-4" strokeWidth={3} /> : null}
          {busy ? t("saving") : saved && !dirty ? t("saved") : t("save")}
        </button>
      </div>
    </form>
  );
}

/** One wish: the title up front; link and note tuck away until you want them. */
function WishRow({
  n,
  item,
  bg,
  badUrl,
  needsTitle,
  onChange,
}: {
  n: number;
  item: WishItem;
  bg: string;
  badUrl: boolean;
  needsTitle: boolean;
  onChange: (patch: Partial<WishItem>) => void;
}) {
  const t = useTranslations("wishlist");
  const [showLink, setShowLink] = useState(!!item.url);
  const [showNote, setShowNote] = useState(!!item.note);
  const linkOpen = showLink || !!item.url;
  const noteOpen = showNote || !!item.note;
  const chip = "inline-flex h-8 items-center gap-1 rounded-full border-2 border-edge bg-white/80 px-3 text-xs font-bold hover:bg-white";

  return (
    <li className={`tile p-2.5 ${bg}`}>
      <div className="flex items-center gap-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border-[3px] border-edge bg-white font-display text-lg font-bold">{n}</span>
        <input
          className="input h-11 min-w-0 rounded-xl text-base shadow-none"
          placeholder={t(`placeholder${n}` as "placeholder1")}
          maxLength={LIMITS.wishTitle}
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          aria-label={t("titleLabel", { n })}
        />
      </div>
      {needsTitle && <p className="mt-1 pl-11 text-xs font-bold text-cherry">{t("needTitle")}</p>}

      {(linkOpen || noteOpen) && (
        <div className="mt-2 grid gap-2 pl-11">
          {linkOpen && (
            <div className="relative">
              <Link2 className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" strokeWidth={2.5} />
              <input
                className={`input h-10 rounded-xl pl-9 text-sm shadow-none ${badUrl ? "ring-4 ring-cherry/50" : ""}`}
                placeholder={t("linkPlaceholder")}
                inputMode="url"
                autoComplete="off"
                autoFocus={showLink && !item.url}
                maxLength={LIMITS.wishUrl}
                value={item.url ?? ""}
                onChange={(e) => onChange({ url: e.target.value })}
                aria-label={t("linkLabel", { n })}
                aria-invalid={badUrl}
              />
            </div>
          )}
          {badUrl && <p className="text-xs font-bold text-cherry">{t("badUrl")}</p>}
          {noteOpen && (
            <div className="relative">
              <StickyNote className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" strokeWidth={2.5} />
              <input
                className="input h-10 rounded-xl pl-9 text-sm shadow-none"
                placeholder={t("notePlaceholder")}
                autoFocus={showNote && !item.note}
                maxLength={LIMITS.wishNote}
                value={item.note ?? ""}
                onChange={(e) => onChange({ note: e.target.value })}
                aria-label={t("noteLabel", { n })}
              />
            </div>
          )}
        </div>
      )}

      {(!linkOpen || !noteOpen) && (
        <div className="mt-2 flex gap-2 pl-11">
          {!linkOpen && (
            <button type="button" className={chip} onClick={() => setShowLink(true)}>
              <Plus className="size-3.5" strokeWidth={3} /> {t("addLink")}
            </button>
          )}
          {!noteOpen && (
            <button type="button" className={chip} onClick={() => setShowNote(true)}>
              <Plus className="size-3.5" strokeWidth={3} /> {t("addNote")}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
