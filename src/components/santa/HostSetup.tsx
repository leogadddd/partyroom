"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, ArrowRight, Check, CircleAlert, Eye, EyeOff, LockKeyhole, LockKeyholeOpen, PartyPopper, Plus, Printer, QrCode, Send, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Avatar } from "@/components/avatars";
import { AvatarPicker } from "@/components/AvatarPicker";
import { Spinner } from "@/components/PartyLoader";
import { SoundToggle } from "@/components/SoundToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CopyButton, Sheet, Toggle } from "@/components/ui";
import { api } from "@/lib/client/api";
import { drawIssues } from "@/lib/draw";
import { CURRENCIES, formatMoney, guessCurrency, LIMITS } from "@/lib/santa";
import type { HostPlayer, HostRule, HostView, RoomSettings } from "@/lib/types";

/* ---------- date helpers (the host types local time; we store UTC) ---------- */

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDue(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Exchange day is a calendar date with no time zone, so format it as UTC to keep the same day everywhere. */
export function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

const useErr = () => {
  const te = useTranslations("errors");
  return (code: string) => (te.has(code) ? te(code) : te("generic"));
};

/* ---------- settings ---------- */

export function SettingsSheet({ open, onClose, token, view, onSaved }: { open: boolean; onClose: () => void; token: string; view: HostView; onSaved: (v: HostView) => void }) {
  const t = useTranslations("setup");
  const tl = useTranslations("lobby");
  const errText = useErr();
  const s = view.room.settings;
  const locked = view.room.status !== "lobby";
  const hasHostSeat = view.players.some((p) => p.isHost);

  const [eventName, setEventName] = useState(s.eventName);
  const [amount, setAmount] = useState(s.budget ? String(s.budget.amount) : "");
  const [currency, setCurrency] = useState<string>(s.budget?.currency ?? guessCurrency());
  const [due, setDue] = useState(toLocalInput(s.wishlistDue));
  const [exchange, setExchange] = useState(s.exchangeDate ?? "");
  const [note, setNote] = useState(s.note ?? "");
  const [password, setPassword] = useState(s.password ?? "");
  const [showPw, setShowPw] = useState(false);
  const [hostPlays, setHostPlays] = useState(s.hostPlays);
  const [hostName, setHostName] = useState("");
  const [hostAvatar, setHostAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const joiningAsHost = hostPlays && !hasHostSeat;
  const canSave = eventName.trim() && (!joiningAsHost || (hostName.trim() && hostAvatar));

  async function save() {
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = {
      budget: amount ? { amount: Number(amount), currency } : null,
      wishlistDue: due ? new Date(due).toISOString() : null,
      exchangeDate: exchange || null,
      note: note.trim() || null,
      password: password.trim() || null,
    };
    if (!locked) {
      body.eventName = eventName;
      body.hostPlays = hostPlays;
      if (joiningAsHost) Object.assign(body, { hostName, hostAvatar });
    }
    const res = await api<HostView>(`/api/h/${token}`, { method: "PATCH", body });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onSaved(res.data);
  }

  return (
    <Sheet open={open} onClose={onClose} title={t("settingsTitle")}>
      {/* This screen's own preferences, kept here so the header stays uncluttered on phones. */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border-[3px] border-edge bg-white px-3 py-2">
          <span className="font-display font-semibold">{tl("sound")}</span>
          <SoundToggle className="size-10" />
        </div>
        <div className="flex items-center justify-between gap-2 rounded-2xl border-[3px] border-edge bg-white px-3 py-2">
          <span className="font-display font-semibold">{tl("theme")}</span>
          <ThemeToggle className="size-10" />
        </div>
      </div>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSave && !busy) save();
        }}
      >
        <div>
          <label className="label" htmlFor="s-name">
            {t("eventName")}
          </label>
          <input id="s-name" className="input" maxLength={40} value={eventName} disabled={locked} onChange={(e) => setEventName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="s-budget">
            {t("budget")}
          </label>
          <div className="flex gap-2">
            <select className="input w-28 shrink-0 px-3" aria-label={t("currency")} value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              id="s-budget"
              className="input min-w-0"
              inputMode="numeric"
              placeholder={t("budgetPlaceholder")}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 7))}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DateField id="s-due" label={t("wishlistDue")} type="datetime-local" value={due} onChange={setDue} clear={t("clear")} />
          <DateField id="s-ex" label={t("exchangeDate")} type="date" value={exchange} onChange={setExchange} clear={t("clear")} />
        </div>
        <div>
          <label className="label" htmlFor="s-note">
            {t("note")}
          </label>
          <textarea
            id="s-note"
            className="input h-24 resize-none py-3"
            maxLength={LIMITS.note}
            placeholder={t("notePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <p className="text-right text-xs font-bold text-ink-soft">{t("counter", { count: note.length, max: LIMITS.note })}</p>
        </div>
        <div>
          <label className="label" htmlFor="s-pw">
            {t("password")}
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" strokeWidth={2.5} />
            <input
              id="s-pw"
              className="input pr-14 pl-11"
              type={showPw ? "text" : "password"}
              maxLength={32}
              autoComplete="off"
              placeholder={t("passwordPlaceholder")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl hover:bg-cream-deep"
              onClick={() => setShowPw(!showPw)}
              aria-label={showPw ? t("hidePassword") : t("showPassword")}
              aria-pressed={showPw}
            >
              {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          <p className="mt-1 text-sm font-semibold text-ink-soft">{t("passwordHint")}</p>
        </div>

        {!locked && (
          <div className="rounded-2xl border-[3px] border-edge bg-white p-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-lg font-semibold">{t("hostPlays")}</p>
                <p className="text-sm font-semibold text-ink-soft">{t("hostPlaysHint")}</p>
              </div>
              <Toggle on={hostPlays} onChange={setHostPlays} label={t("hostPlays")} />
            </div>
            {!hostPlays && hasHostSeat && <p className="mt-2 text-sm font-bold text-cherry">{t("hostOffWarning")}</p>}
            {joiningAsHost && (
              <div className="mt-3 space-y-3 border-t-2 border-dashed border-edge/25 pt-3">
                <div>
                  <label className="label" htmlFor="s-host-name">
                    {t("yourName")}
                  </label>
                  <input id="s-host-name" className="input" maxLength={20} placeholder={t("yourNamePlaceholder")} value={hostName} onChange={(e) => setHostName(e.target.value)} />
                </div>
                <div>
                  <p className="label">{t("yourLook")}</p>
                  <AvatarPicker value={hostAvatar} onChange={setHostAvatar} size={52} />
                </div>
              </div>
            )}
          </div>
        )}
        {locked && <p className="text-sm font-semibold text-ink-soft">{t("lockedNote")}</p>}
        {error && <p className="rounded-2xl border-[3px] border-edge bg-cherry p-3 font-bold text-white">{errText(error)}</p>}
        <button className="btn btn-primary w-full" disabled={!canSave || busy}>
          {busy ? <Spinner /> : <Check className="size-5" strokeWidth={3} />} {busy ? t("saving") : t("save")}
        </button>
      </form>
    </Sheet>
  );
}

function DateField({ id, label, type, value, onChange, clear }: { id: string; label: string; type: string; value: string; onChange: (v: string) => void; clear: string }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        {value && (
          <button type="button" className="mb-1.5 text-xs font-bold text-ink-soft underline" onClick={() => onChange("")}>
            {clear}
          </button>
        )}
      </div>
      <input id={id} type={type} className="input px-3 text-base" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** Four tappable tiles summarising the settings. */
export function SettingsSummary({ settings, onEdit }: { settings: RoomSettings; onEdit: () => void }) {
  const t = useTranslations("setup");
  const tiles: [string, string, string][] = [
    [t("tileBudget"), settings.budget ? t("tileBudgetValue", { amount: formatMoney(settings.budget) }) : t("tileNone"), "bg-mint"],
    [t("tileDue"), settings.wishlistDue ? formatDue(settings.wishlistDue) : t("tileNoDue"), "bg-pink"],
    [t("tileExchange"), settings.exchangeDate ? formatDay(settings.exchangeDate) : t("tileTbd"), "bg-peach"],
    [t("tileHostPlays"), settings.hostPlays ? t("yes") : t("no"), "bg-lilac"],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(([k, v, bg]) => (
          <button key={k} type="button" onClick={onEdit} className={`tile lift min-w-0 p-3 text-left ${bg}`}>
            <p className="text-xs font-bold text-ink-soft uppercase">{k}</p>
            <p className="truncate font-display leading-tight font-semibold">{v}</p>
          </button>
        ))}
      </div>
      <button type="button" onClick={onEdit} className={`tile lift mt-3 flex w-full min-w-0 items-center gap-3 p-3 text-left ${settings.password ? "bg-butter" : "bg-sky"}`}>
        {settings.password ? <LockKeyhole className="size-6 shrink-0" strokeWidth={2.5} /> : <LockKeyholeOpen className="size-6 shrink-0" strokeWidth={2.5} />}
        <span className="min-w-0">
          <span className="block text-xs font-bold text-ink-soft uppercase">{t("tilePassword")}</span>
          <span className="block truncate font-display leading-tight font-semibold">{settings.password ?? t("tileOpen")}</span>
        </span>
      </button>
      {settings.note && <p className="mt-3 rounded-2xl border-2 border-dashed border-edge/40 px-3 py-2 font-hand text-xl break-words">&ldquo;{settings.note}&rdquo;</p>}
    </div>
  );
}

/* ---------- people ---------- */

export function AddPersonSheet({
  open,
  onClose,
  token,
  players,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  token: string;
  players: HostPlayer[];
  onAdded: (name: string) => void;
}) {
  const t = useTranslations("setup");
  const errText = useErr();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dup = players.some((p) => p.name.toLocaleLowerCase() === name.trim().replace(/\s+/g, " ").toLocaleLowerCase());

  async function add() {
    setBusy(true);
    setError(null);
    const res = await api<{ id: string }>(`/api/h/${token}/players`, { method: "POST", body: { name } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onAdded(name.trim());
  }

  return (
    <Sheet open={open} onClose={onClose} title={t("addTitle")}>
      <p className="mb-3 font-semibold text-ink-soft">{t("addHint")}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && !dup && !busy) add();
        }}
      >
        <input
          className="input"
          placeholder={t("theirName")}
          aria-label={t("theirName")}
          maxLength={20}
          value={name}
          autoFocus
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
        {(dup || error) && <p className="mt-1 text-sm font-bold text-cherry">{errText(dup ? "name_taken" : error!)}</p>}
        <button className="btn btn-primary mt-4 w-full" disabled={!name.trim() || dup || busy}>
          {busy ? <Spinner /> : <UserPlus className="size-5" />} {busy ? t("adding") : t("add")}
        </button>
      </form>
    </Sheet>
  );
}

/** Share / copy / QR / print / sent row for someone the host added by hand. */
export function ManualActions({
  player,
  eventName,
  link,
  onQr,
  onSent,
  onToast,
  printHref,
}: {
  player: HostPlayer;
  eventName: string;
  link: string;
  onQr: () => void;
  onSent: (v: boolean) => void;
  onToast: (m: string) => void;
  printHref: string;
}) {
  const t = useTranslations("setup");
  return (
    <div className="@container mt-3 border-t-2 border-dashed border-edge/25 pt-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn btn-sm btn-primary px-2.5"
          aria-label={t("share")}
          onClick={async () => {
            const text = t("shareText", { event: eventName, link });
            if (navigator.share) {
              try {
                await navigator.share({ text });
                onSent(true);
              } catch {}
            } else {
              await navigator.clipboard?.writeText(text).catch(() => {});
              onToast(t("messageCopied"));
            }
          }}
        >
          <Send className="size-4" /> <span className="hidden @[18rem]:inline">{t("share")}</span>
        </button>
        <CopyButton text={link} label="" ariaLabel={t("copyLink")} className="btn btn-sm px-2.5" />
        <button type="button" className="btn btn-sm px-2.5" aria-label={t("showQr")} title={t("showQr")} onClick={onQr}>
          <QrCode className="size-4" />
        </button>
        <Link className="btn btn-sm px-2.5" aria-label={t("printCard")} title={t("printCard")} href={printHref}>
          <Printer className="size-4" />
        </Link>
        <label className="ml-auto flex shrink-0 cursor-pointer items-center gap-2 pl-1 text-sm font-bold">
          <input type="checkbox" className="size-5 accent-leaf" checked={player.linkSent} onChange={(e) => onSent(e.target.checked)} />
          {t("sent")}
        </label>
      </div>
    </div>
  );
}

export function PlayerQrSheet({ player, link, onClose }: { player: HostPlayer | null; link: string; onClose: () => void }) {
  const t = useTranslations("setup");
  return (
    <Sheet open={!!player} onClose={onClose} title={t("qrTitle")}>
      {player && (
        <div className="text-center">
          <Avatar id={player.avatar} size={72} className="mx-auto" />
          <p className="mt-2 font-display text-2xl font-bold">{player.name}</p>
          <div className="qr-paper mx-auto mt-4 w-fit rounded-3xl border-[3px] border-edge p-4 shadow-pop">
            <QRCodeSVG value={link} size={240} fgColor="#231b16" />
          </div>
          <p className="mt-4 font-hand text-xl">{t("qrNote", { name: player.name })}</p>
        </div>
      )}
    </Sheet>
  );
}

/* ---------- rules ---------- */

/** A wrapping grid of faces; any number can be picked. People on the other side are greyed out. */
function GroupPicker({
  title,
  players,
  value,
  onChange,
  taken,
  tone,
}: {
  title: string;
  players: HostPlayer[];
  value: string[];
  onChange: (ids: string[]) => void;
  /** Picked on the other side: can't also be here. */
  taken: string[];
  tone: string;
}) {
  const t = useTranslations("setup");
  const free = players.filter((p) => !taken.includes(p.id));
  const allOn = free.length > 0 && free.every((p) => value.includes(p.id));
  return (
    <div className={`flex min-w-0 flex-col rounded-2xl border-[3px] border-edge p-3 ${tone}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-display text-lg font-semibold">{title}</p>
        <button type="button" className="rounded-lg px-2 py-0.5 text-sm font-bold underline-offset-2 hover:underline" onClick={() => onChange(allOn ? [] : free.map((p) => p.id))}>
          {allOn ? t("ruleClear") : t("ruleAll")}
        </button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1" role="group" aria-label={title}>
        {players.map((p) => {
          const on = value.includes(p.id);
          const off = taken.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              aria-label={p.name}
              disabled={off}
              onClick={() => onChange(on ? value.filter((id) => id !== p.id) : [...value, p.id])}
              className={`relative flex flex-col items-center gap-1 rounded-xl p-1.5 transition ${on ? "bg-white shadow-pop-sm ring-[3px] ring-edge" : "hover:bg-white/60"} ${off ? "opacity-30" : ""}`}
            >
              <Avatar id={p.avatar} size={52} alive={false} />
              {on && (
                <span className="absolute top-0.5 right-1 flex size-5 items-center justify-center rounded-full border-2 border-edge bg-mint">
                  <Check className="size-3" strokeWidth={4} />
                </span>
              )}
              <span className="w-full truncate text-center text-xs font-bold">{p.name}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-auto pt-2 text-sm font-semibold text-ink-soft">{value.length ? names(players, value) : t("rulePickSome")}</p>
    </div>
  );
}

const names = (players: HostPlayer[], ids: string[]) => {
  const n = ids.map((id) => players.find((p) => p.id === id)?.name ?? "?");
  return n.length > 3 ? `${n.slice(0, 3).join(", ")} +${n.length - 3}` : n.join(", ");
};

export function RuleSheet({ open, onClose, token, players, onAdded }: { open: boolean; onClose: () => void; token: string; players: HostPlayer[]; onAdded: () => void }) {
  const t = useTranslations("setup");
  const errText = useErr();
  const [a, setA] = useState<string[]>([]);
  const [b, setB] = useState<string[]>([]);
  const [both, setBoth] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pairs = a.length * b.length;

  async function add() {
    if (!pairs) return;
    setBusy(true);
    setError(null);
    const res = await api(`/api/h/${token}/rules`, { method: "POST", body: { a, b, both } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onAdded();
  }

  const modes = [
    { both: true, icon: ArrowLeftRight, title: t("ruleModeApart"), hint: t("ruleModeApartHint") },
    { both: false, icon: ArrowRight, title: t("ruleModeOneWay"), hint: t("ruleModeOneWayHint") },
  ];
  const Arrow = both ? ArrowLeftRight : ArrowRight;

  return (
    <Sheet open={open} onClose={onClose} title={t("ruleTitle")} size="lg">
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("ruleTitle")}>
        {modes.map((m) => {
          const on = both === m.both;
          return (
            <button
              key={String(m.both)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setBoth(m.both)}
              className={`flex items-start gap-3 rounded-2xl border-[3px] border-edge p-3 text-left transition ${on ? "bg-butter shadow-pop-sm" : "bg-white opacity-70 hover:opacity-100"}`}
            >
              <m.icon className="mt-0.5 size-6 shrink-0 text-cherry" strokeWidth={3} />
              <span>
                <span className="block font-bold">{m.title}</span>
                <span className="block text-sm font-semibold text-ink-soft">{m.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <GroupPicker title={both ? t("ruleSideA") : t("ruleWho")} players={players} value={a} onChange={setA} taken={b} tone="bg-sky/40" />
        <div className="flex items-center justify-center">
          <span className="flex size-11 items-center justify-center rounded-full border-[3px] border-edge bg-white shadow-pop-sm">
            <Arrow className="size-5 rotate-90 text-cherry sm:rotate-0" strokeWidth={3} />
          </span>
        </div>
        <GroupPicker title={both ? t("ruleSideB") : t("ruleCantDraw")} players={players} value={b} onChange={setB} taken={a} tone="bg-pink/30" />
      </div>

      <p className="mt-4 text-center font-semibold">
        {pairs
          ? t(both ? "ruleSummaryApart" : "ruleSummaryOneWay", { a: names(players, a), b: names(players, b) })
          : t("ruleSummaryEmpty")}
      </p>
      {error && <p className="mt-3 text-center text-sm font-bold text-cherry">{errText(error)}</p>}
      <button type="button" className="btn btn-primary mt-3 w-full" disabled={!pairs || busy} onClick={add}>
        {busy ? <Spinner /> : <Plus className="size-5" strokeWidth={3} />} {t("addRuleButton", { count: Math.max(pairs, 1) })}
      </button>
    </Sheet>
  );
}

export function RulesSection({
  token,
  players,
  rules,
  lobby,
  onAddRule,
  onChanged,
}: {
  token: string;
  players: HostPlayer[];
  rules: HostRule[];
  lobby: boolean;
  onAddRule: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("setup");
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";
  const avatar = (id: string) => players.find((p) => p.id === id)?.avatar ?? "bear";
  const issues = drawIssues(players, rules);

  return (
    <section>
      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">{t("rulesTitle")}</h2>
        {lobby && (
          <button type="button" className="btn btn-sm" onClick={onAddRule} disabled={players.length < 2} title={players.length < 2 ? t("needTwo") : undefined}>
            <Plus className="size-4" strokeWidth={3} /> {t("addRule")}
          </button>
        )}
      </div>
      {rules.length === 0 && <p className="font-semibold text-ink-soft">{t("noRules")}</p>}
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {rules.map((r) => (
            <motion.li
              key={`${r.a}-${r.b}`}
              layout
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="flex min-w-0 flex-wrap items-center gap-2 rounded-2xl border-[3px] border-edge bg-white p-2.5 pl-3 shadow-pop-sm"
            >
              <Avatar id={avatar(r.a)} size={30} alive={false} />
              <span className="font-bold">{name(r.a)}</span>
              {r.both ? <ArrowLeftRight className="size-5 shrink-0 text-cherry" strokeWidth={3} /> : <ArrowRight className="size-5 shrink-0 text-cherry" strokeWidth={3} />}
              <Avatar id={avatar(r.b)} size={30} alive={false} />
              <span className="font-bold">{name(r.b)}</span>
              <span className="text-sm font-semibold text-ink-soft">{r.both ? t("eachOther") : t("oneWay")}</span>
              {lobby && (
                <button
                  type="button"
                  className="ml-auto rounded-lg p-1 hover:bg-cream"
                  aria-label={t("removeRule", { a: name(r.a), b: name(r.b) })}
                  onClick={async () => {
                    await api(`/api/h/${token}/rules?a=${r.a}&b=${r.b}`, { method: "DELETE" });
                    onChanged();
                  }}
                >
                  <X className="size-5" strokeWidth={2.75} />
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {lobby && <DrawCheck issues={issues} count={players.length} />}
    </section>
  );
}

function DrawCheck({ issues, count }: { issues: ReturnType<typeof drawIssues>; count: number }) {
  const t = useTranslations("setup");
  const ok = issues.length === 0;
  return (
    <motion.div
      layout
      className={`mt-5 flex gap-3 rounded-2xl border-[3px] border-edge p-3 shadow-pop-sm ${ok ? "bg-mint" : "bg-cherry text-white"}`}
      role="status"
      aria-live="polite"
    >
      {ok ? <PartyPopper className="mt-0.5 size-6 shrink-0" /> : <CircleAlert className="mt-0.5 size-6 shrink-0" />}
      <div>
        <p className="font-display text-lg font-semibold">{ok ? t("readyTitle") : t("blockedTitle")}</p>
        {ok ? (
          <p className="text-sm font-semibold">{t("readyBody", { count })}</p>
        ) : (
          <ul className="text-sm font-bold">
            {issues.map((i, n) => (
              <li key={n}>
                {i.code === "too_few" ? t("issues.too_few", { count: i.count, min: LIMITS.minPlayers }) : i.code === "no_pairing" ? t("issues.no_pairing") : t(`issues.${i.code}`, { name: i.name })}
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
