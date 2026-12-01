"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  CopyPlus,
  Gift,
  Hourglass,
  Link2,
  MoreHorizontal,
  Pencil,
  Printer,
  QrCode,
  Send,
  Settings2,
  Shuffle,
  Trash2,
  Tv,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { DrawAnimation } from "@/components/DrawAnimation";
import { CopyButton, Doodle, Phone, ProgressDots, Sheet, Sticker, Toggle, TopBar, useToast } from "@/components/ui";
import { drawProblems } from "@/lib/draw";
import { daysUntil, EXCLUSIONS, fmtDate, LATE_JOINERS, money, PLAYERS, playerLink, ROOM, type Exclusion, type Player } from "@/lib/mock";

const JOIN_URL = `https://partyroom.app/j/${ROOM.code}`;

function HostDashboard() {
  const params = useSearchParams();
  const [stage, setStage] = useState<"lobby" | "drawn">(params.get("stage") === "drawn" ? "drawn" : "lobby");
  const [tv, setTv] = useState(params.get("tv") === "1");
  const [players, setPlayers] = useState<Player[]>(PLAYERS);
  const [rules, setRules] = useState<Exclusion[]>(EXCLUSIONS);
  const [settings, setSettings] = useState(ROOM);
  const [sheet, setSheet] = useState<null | "settings" | "add" | "rule" | "confirm" | { qr: Player } | { menu: Player }>(null);
  const [drawing, setDrawing] = useState(false);
  const toast = useToast();

  // Lobby demo: new guests trickle in.
  useEffect(() => {
    if (stage !== "lobby") return;
    let i = 0;
    const t = setInterval(() => {
      if (i >= LATE_JOINERS.length) return clearInterval(t);
      const p = LATE_JOINERS[i++];
      setPlayers((ps) => (ps.some((x) => x.id === p.id) ? ps : [...ps, p]));
    }, 5000);
    return () => clearInterval(t);
  }, [stage]);

  const problems = useMemo(() => drawProblems(players, rules), [players, rules]);
  const complete = players.filter((p) => p.wishlist === 3).length;
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";
  const me = players.find((p) => p.isHost);

  if (tv) return <TvMode players={players} stage={stage} complete={complete} onExit={() => setTv(false)} />;

  return (
    <Phone className="md:max-w-3xl">
      {toast.node}
      {drawing && (
        <DrawAnimation
          players={players}
          onDone={() => {
            setDrawing(false);
            setStage("drawn");
          }}
        />
      )}

      <TopBar
        right={
          <div className="flex gap-2">
            <button className="icon-btn" aria-label="TV mode" onClick={() => setTv(true)}>
              <Tv className="size-5" strokeWidth={2.5} />
            </button>
            <button className="icon-btn" aria-label="Settings" onClick={() => setSheet("settings")}>
              <Settings2 className="size-5" strokeWidth={2.5} />
            </button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className={`chip ${stage === "lobby" ? "bg-mint" : "bg-lilac"}`}>
          <span className={`size-2.5 rounded-full ${stage === "lobby" ? "animate-pulse bg-leaf" : "bg-ink"}`} />
          {stage === "lobby" ? "Lobby open" : "Names drawn"}
        </span>
        <span className="chip">
          <Hourglass className="size-3.5" /> Room ends {fmtDate(settings.expiresAt)}
        </span>
      </div>
      <h1 className="font-display text-4xl leading-tight font-bold">{settings.eventName}</h1>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {/* code + QR */}
        {stage === "lobby" ? (
          <section className="card relative flex items-center gap-4 bg-sky p-4">
            <Sticker className="absolute -top-3 -left-2" tilt={-6}>
              join here!
            </Sticker>
            <div className="shrink-0 rounded-2xl border-[3px] border-edge qr-paper p-2">
              <QRCodeSVG value={JOIN_URL} size={104} fgColor="#231b16" />
            </div>
            <div className="min-w-0">
              <p className="label">Room code</p>
              <p className="font-display text-4xl font-bold tracking-wide">{ROOM.code}</p>
              <p className="truncate text-sm font-bold text-ink-soft">partyroom.app</p>
            </div>
          </section>
        ) : (
          <section className="card relative overflow-hidden bg-lilac p-5">
            <Doodle kind="star" color="#ffd43b" className="absolute -top-1 right-3 size-12 rotate-12" />
            <p className="font-display text-3xl font-bold">Names are drawn!</p>
            <p className="mt-1 font-semibold">Joining is closed. Nobody, not even you, can see who drew whom.</p>
            <button className="btn btn-sm mt-3" onClick={() => toast.show("New room created with the same settings")}>
              <CopyPlus className="size-4" /> Copy settings to a new room
            </button>
          </section>
        )}

        {/* progress */}
        <section className="card bg-butter p-4">
          <p className="label">Wishlists</p>
          <p className="font-display text-3xl font-bold">
            {complete} of {players.length} <span className="text-xl font-semibold">complete</span>
          </p>
          <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-edge bg-white">
            <motion.div className="h-full bg-orange" animate={{ width: `${(complete / players.length) * 100}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Countdown icon={<Clock className="size-4" />} label="Wishlists due" iso={settings.wishlistDue} />
            <Countdown icon={<Gift className="size-4" />} label="Exchange" iso={settings.exchangeDate} />
          </div>
        </section>
      </div>

      {/* host's own link */}
      {settings.hostPlays && me && (
        <section className="card mt-4 flex items-center gap-3 p-3">
          <Avatar id={me.avatar} size={48} />
          <div className="min-w-0 flex-1">
            <p className="font-display font-semibold">Your player link</p>
            <p className="truncate text-sm font-semibold text-ink-soft">Your match and wishlist live here</p>
          </div>
          <Link href="/mockups/player?stage=drawn" className="btn btn-sm btn-primary">
            Open
          </Link>
        </section>
      )}

      {/* settings summary */}
      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Budget", settings.budget ? `${money(settings.budget)} max` : "None", "bg-mint"],
          ["Wishlists due", settings.wishlistDue ? fmtDate(settings.wishlistDue, true) : "Never", "bg-pink"],
          ["Exchange", settings.exchangeDate ? fmtDate(settings.exchangeDate) : "TBD", "bg-peach"],
          ["Host plays", settings.hostPlays ? "Yes" : "No", "bg-lilac"],
        ].map(([k, v, bg]) => (
          <button key={k} onClick={() => setSheet("settings")} className={`tile p-3 text-left ${bg}`}>
            <p className="text-xs font-bold text-ink-soft uppercase">{k}</p>
            <p className="font-display leading-tight font-semibold">{v}</p>
          </button>
        ))}
      </section>
      {settings.note && (
        <p className="mt-3 rounded-2xl border-2 border-dashed border-edge/40 px-3 py-2 font-hand text-xl">&ldquo;{settings.note}&rdquo;</p>
      )}

      {/* players */}
      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">
          Players <span className="text-ink-soft">{players.length}</span>
        </h2>
        {stage === "lobby" && (
          <button className="btn btn-sm" onClick={() => setSheet("add")}>
            <UserPlus className="size-4" strokeWidth={2.75} /> Add person
          </button>
        )}
      </div>
      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {players.map((p) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              className="card p-3"
            >
              <div className="flex items-center gap-3">
                <Avatar id={p.avatar} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg leading-tight font-semibold">{p.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    {p.isHost && <span className="rounded-md border-2 border-edge bg-sun px-1.5">host</span>}
                    <span className={`rounded-md border-2 border-edge px-1.5 ${p.isManual ? "bg-peach" : "bg-sky"}`}>{p.isManual ? "added by you" : "joined"}</span>
                    <ProgressDots value={p.wishlist} />
                  </div>
                </div>
                <button className="icon-btn size-10" aria-label={`More for ${p.name}`} onClick={() => setSheet({ menu: p })}>
                  <MoreHorizontal className="size-5" strokeWidth={2.75} />
                </button>
              </div>

              {p.isManual && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t-2 border-dashed border-edge/25 pt-3">
                  <button
                    className="btn btn-sm btn-primary px-3"
                    onClick={() => {
                      const text = `You're in the ${settings.eventName} Secret Santa! Open your private link: ${playerLink(p.id)}`;
                      if (navigator.share) navigator.share({ text }).catch(() => {});
                      else {
                        navigator.clipboard?.writeText(text);
                        toast.show("Message copied");
                      }
                    }}
                  >
                    <Send className="size-4" /> Share
                  </button>
                  <CopyButton text={playerLink(p.id)} label="Link" className="btn btn-sm px-3" />
                  <button className="btn btn-sm px-3" aria-label="Show QR" onClick={() => setSheet({ qr: p })}>
                    <QrCode className="size-4" />
                  </button>
                  <Link className="btn btn-sm px-3" aria-label="Print card" href={`/mockups/print?id=${p.id}`}>
                    <Printer className="size-4" />
                  </Link>
                  <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-bold">
                    <input
                      type="checkbox"
                      className="size-5 accent-leaf"
                      checked={p.linkSent}
                      onChange={(e) => setPlayers((ps) => ps.map((x) => (x.id === p.id ? { ...x, linkSent: e.target.checked } : x)))}
                    />
                    Sent
                  </label>
                </div>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {/* rules */}
      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">Can&apos;t-draw rules</h2>
        {stage === "lobby" && (
          <button className="btn btn-sm" onClick={() => setSheet("rule")}>
            + Rule
          </button>
        )}
      </div>
      {rules.length === 0 && <p className="font-semibold text-ink-soft">No rules. Anyone can draw anyone.</p>}
      <ul className="space-y-2">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-2xl border-[3px] border-edge bg-white p-2.5 pl-3 shadow-pop-sm">
            <span className="font-bold">{name(r.a)}</span>
            {r.both ? <ArrowLeftRight className="size-5 text-cherry" strokeWidth={3} /> : <ArrowRight className="size-5 text-cherry" strokeWidth={3} />}
            <span className="font-bold">{name(r.b)}</span>
            <span className="text-sm font-semibold text-ink-soft">{r.both ? "can't draw each other" : "can't draw"}</span>
            {stage === "lobby" && (
              <button className="ml-auto rounded-lg p-1 hover:bg-cream" aria-label="Remove rule" onClick={() => setRules((rs) => rs.filter((x) => x.id !== r.id))}>
                <X className="size-5" strokeWidth={2.75} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {/* problems */}
      {stage === "lobby" && problems.length > 0 && (
        <div className="mt-4 rounded-2xl border-[3px] border-edge bg-cherry p-3 font-bold text-white shadow-pop-sm">
          {problems.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}

      {/* draw button */}
      {stage === "lobby" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-edge bg-cream/95 p-4 backdrop-blur">
          <div className="mx-auto flex max-w-md items-center gap-3 md:max-w-3xl">
            <p className="hidden flex-1 font-semibold sm:block">
              {problems.length ? "Fix the rules above to draw." : `${players.length} players ready. Joining closes when you draw.`}
            </p>
            <button className="btn btn-primary h-16 flex-1 text-xl sm:flex-none sm:px-8" disabled={problems.length > 0} onClick={() => setSheet("confirm")}>
              <Shuffle className="size-6" strokeWidth={2.75} /> Draw names
            </button>
          </div>
        </div>
      )}

      {/* ---------- sheets ---------- */}
      <Sheet open={sheet === "confirm"} onClose={() => setSheet(null)} title="Draw names?">
        <p className="text-lg font-semibold">
          This is final. To change players later you&apos;ll need a new room.
        </p>
        <div className="my-4 flex -space-x-3">
          {players.slice(0, 9).map((p) => (
            <Avatar key={p.id} id={p.avatar} size={44} />
          ))}
        </div>
        <ul className="mb-5 space-y-1 font-semibold text-ink-soft">
          <li>• {players.length} players, {rules.length} rules</li>
          <li>• Budget, dates and note stay editable</li>
          <li>• Nobody sees the full list, including you</li>
        </ul>
        <div className="flex gap-3">
          <button className="btn flex-1" onClick={() => setSheet(null)}>
            Not yet
          </button>
          <button
            className="btn btn-primary flex-1"
            onClick={() => {
              setSheet(null);
              setDrawing(true);
            }}
          >
            Draw!
          </button>
        </div>
      </Sheet>

      <SettingsSheet key={`s-${sheet === "settings"}`} open={sheet === "settings"} onClose={() => setSheet(null)} settings={settings} locked={stage === "drawn"} onSave={setSettings} />

      <AddPersonSheet
        key={`a-${sheet === "add"}`}
        open={sheet === "add"}
        onClose={() => setSheet(null)}
        taken={players.map((p) => p.name.toLowerCase())}
        onAdd={(n) => {
          setPlayers((ps) => [
            ...ps,
            { id: `m${Date.now()}`, name: n, avatar: AVATAR_IDS[ps.length % AVATAR_IDS.length], isManual: true, linkSent: false, wishlist: 0 },
          ]);
          setSheet(null);
          toast.show(`${n} added with their own link`);
        }}
      />

      <RuleSheet
        key={`r-${sheet === "rule"}`}
        open={sheet === "rule"}
        onClose={() => setSheet(null)}
        players={players}
        onAdd={(r) => {
          setRules((rs) => [...rs, r]);
          setSheet(null);
        }}
      />

      <Sheet open={!!sheet && typeof sheet === "object" && "qr" in sheet} onClose={() => setSheet(null)} title="Scan to open your link">
        {sheet && typeof sheet === "object" && "qr" in sheet && (
          <div className="text-center">
            <Avatar id={sheet.qr.avatar} size={72} className="mx-auto" />
            <p className="mt-2 font-display text-2xl font-bold">{sheet.qr.name}</p>
            <div className="mx-auto mt-4 w-fit rounded-3xl border-[3px] border-edge qr-paper p-4 shadow-pop">
              <QRCodeSVG value={playerLink(sheet.qr.id)} size={240} fgColor="#231b16" />
            </div>
            <p className="mt-4 font-hand text-xl">this link is just for {sheet.qr.name}. keep it secret!</p>
          </div>
        )}
      </Sheet>

      <Sheet open={!!sheet && typeof sheet === "object" && "menu" in sheet} onClose={() => setSheet(null)} title={sheet && typeof sheet === "object" && "menu" in sheet ? sheet.menu.name : ""}>
        {sheet && typeof sheet === "object" && "menu" in sheet && (
          <div className="space-y-3">
            <CopyButton text={playerLink(sheet.menu.id)} label="Copy their private link" className="btn w-full" />
            <p className="px-1 text-sm font-semibold text-ink-soft">You can re-share links anytime. You&apos;ll never see who they drew.</p>
            {stage === "lobby" ? (
              <>
                <button className="btn w-full" onClick={() => toast.show("Rename is wired up in the real app")}>
                  <Pencil className="size-4" /> Rename
                </button>
                <button
                  className="btn w-full text-cherry"
                  onClick={() => {
                    const id = sheet.menu.id;
                    setPlayers((ps) => ps.filter((x) => x.id !== id));
                    setRules((rs) => rs.filter((r) => r.a !== id && r.b !== id));
                    setSheet(null);
                  }}
                >
                  <Trash2 className="size-4" /> Remove from room
                </button>
              </>
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-edge/40 p-3 text-sm font-semibold">
                The draw is final, so players can&apos;t be renamed or removed. Need changes? Copy settings to a new room.
              </p>
            )}
          </div>
        )}
      </Sheet>
    </Phone>
  );
}

function Countdown({ icon, label, iso }: { icon: React.ReactNode; label: string; iso?: string }) {
  if (!iso) return null;
  const d = daysUntil(iso);
  return (
    <div className="rounded-xl border-2 border-edge bg-white p-2">
      <p className="flex items-center gap-1 text-xs font-bold text-ink-soft">
        {icon} {label}
      </p>
      <p className="font-display text-lg leading-tight font-semibold">{d === 0 ? "Today!" : `${d} day${d === 1 ? "" : "s"}`}</p>
      <p className="text-xs font-semibold text-ink-soft">{fmtDate(iso)}</p>
    </div>
  );
}

function SettingsSheet({
  open,
  onClose,
  settings,
  locked,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  settings: typeof ROOM;
  locked: boolean;
  onSave: (s: typeof ROOM) => void;
}) {
  const [s, setS] = useState(settings);
  return (
    <Sheet open={open} onClose={onClose} title="Room settings">
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="s-name">
            Event name
          </label>
          <input id="s-name" className="input" maxLength={40} value={s.eventName} disabled={locked} onChange={(e) => setS({ ...s, eventName: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="s-budget">
            Budget
          </label>
          <div className="flex gap-2">
            <select className="input w-28" value={s.budget.currency} onChange={(e) => setS({ ...s, budget: { ...s.budget, currency: e.target.value } })}>
              {["USD", "EUR", "GBP", "PHP", "CAD", "AUD"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              id="s-budget"
              className="input"
              inputMode="numeric"
              value={s.budget.amount}
              onChange={(e) => setS({ ...s, budget: { ...s.budget, amount: Number(e.target.value.replace(/\D/g, "")) || 0 } })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="s-due">
              Wishlists due
            </label>
            <input id="s-due" type="datetime-local" className="input px-2 text-sm" value={s.wishlistDue.slice(0, 16)} onChange={(e) => setS({ ...s, wishlistDue: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="s-ex">
              Exchange day
            </label>
            <input id="s-ex" type="date" className="input px-2 text-sm" value={s.exchangeDate} onChange={(e) => setS({ ...s, exchangeDate: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-note">
            Note to players
          </label>
          <textarea id="s-note" className="input h-24 py-3" maxLength={200} value={s.note} onChange={(e) => setS({ ...s, note: e.target.value })} />
          <p className="text-right text-xs font-bold text-ink-soft">{s.note.length}/200</p>
        </div>
        <div className="flex items-center justify-between">
          <p className="font-display text-lg font-semibold">I&apos;m playing too</p>
          <Toggle on={s.hostPlays} onChange={(v) => !locked && setS({ ...s, hostPlays: v })} label="Host plays" />
        </div>
        {locked && <p className="text-sm font-semibold text-ink-soft">Names are drawn: the event name and players are locked. Budget, dates and note can still change.</p>}
        <button
          className="btn btn-primary w-full"
          onClick={() => {
            onSave(s);
            onClose();
          }}
        >
          <Check className="size-5" strokeWidth={3} /> Save
        </button>
      </div>
    </Sheet>
  );
}

function AddPersonSheet({ open, onClose, onAdd, taken }: { open: boolean; onClose: () => void; onAdd: (n: string) => void; taken: string[] }) {
  const [n, setN] = useState("");
  const dup = taken.includes(n.trim().toLowerCase());
  return (
    <Sheet open={open} onClose={onClose} title="Add a person">
      <p className="mb-3 font-semibold text-ink-soft">For someone without a phone here, like remote family. They get their own private link you can share or print.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (n.trim() && !dup) onAdd(n.trim());
        }}
      >
        <input className="input" placeholder="Their name" maxLength={20} value={n} autoFocus onChange={(e) => setN(e.target.value)} />
        {dup && <p className="mt-1 text-sm font-bold text-cherry">That name is taken in this room.</p>}
        <button className="btn btn-primary mt-4 w-full" disabled={!n.trim() || dup}>
          <UserPlus className="size-5" /> Add
        </button>
      </form>
    </Sheet>
  );
}

function Picker({ players, value, onPick, exclude }: { players: Player[]; value: string | null; onPick: (id: string) => void; exclude?: string | null }) {
  return (
    <div className="flex gap-2 overflow-x-auto pt-1 pb-2">
      {players
        .filter((p) => p.id !== exclude)
        .map((p) => (
          <button key={p.id} onClick={() => onPick(p.id)} className={`flex w-16 shrink-0 flex-col items-center gap-1 rounded-xl p-1 ${value === p.id ? "bg-orange/25" : ""}`}>
            <Avatar id={p.avatar} size={48} ring={value === p.id} />
            <span className="w-full truncate text-center text-xs font-bold">{p.name}</span>
          </button>
        ))}
    </div>
  );
}

function RuleSheet({ open, onClose, players, onAdd }: { open: boolean; onClose: () => void; players: Player[]; onAdd: (r: Exclusion) => void }) {
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const [both, setBoth] = useState(true);

  return (
    <Sheet open={open} onClose={onClose} title="Add a rule">
      <p className="label">Who…</p>
      <Picker players={players} value={a} onPick={setA} />
      <p className="label mt-2">…can&apos;t draw</p>
      <Picker players={players} value={b} onPick={setB} exclude={a} />
      <div className="mt-3 flex items-center justify-between rounded-2xl border-[3px] border-edge bg-white p-3">
        <div>
          <p className="font-bold">Both ways</p>
          <p className="text-sm font-semibold text-ink-soft">Couples, siblings, last year&apos;s match</p>
        </div>
        <Toggle on={both} onChange={setBoth} label="Both ways" />
      </div>
      <button className="btn btn-primary mt-4 w-full" disabled={!a || !b} onClick={() => a && b && onAdd({ id: `x${Date.now()}`, a, b, both })}>
        Add rule
      </button>
    </Sheet>
  );
}

/* ---------- TV mode: wide layout readable across the room ---------- */

function TvMode({ players, stage, complete, onExit }: { players: Player[]; stage: string; complete: number; onExit: () => void }) {
  return (
    <main className="relative flex min-h-dvh flex-col p-8 lg:p-12">
      <button className="icon-btn no-print absolute top-6 right-6 z-10" onClick={onExit} aria-label="Exit TV mode">
        <X className="size-5" strokeWidth={2.75} />
      </button>
      <div className="flex items-end gap-4">
        <h1 className="font-display text-5xl font-bold lg:text-7xl">{ROOM.eventName}</h1>
        <Sticker tilt={-5} className="mb-3 text-2xl">
          it&apos;s a secret!
        </Sticker>
      </div>
      <div className="mt-8 grid flex-1 gap-10 lg:grid-cols-[auto_1fr]">
        <section className="card flex flex-col items-center justify-center bg-sky p-8 lg:p-10">
          {stage === "lobby" ? (
            <>
              <div className="rounded-3xl border-[4px] border-edge qr-paper p-5">
                <QRCodeSVG value={JOIN_URL} size={320} fgColor="#231b16" />
              </div>
              <p className="mt-6 text-2xl font-bold text-ink-soft">Scan, or go to partyroom.app and type</p>
              <p className="font-display text-7xl font-bold tracking-wider lg:text-8xl">{ROOM.code}</p>
            </>
          ) : (
            <div className="text-center">
              <Doodle kind="star" color="#ffd43b" className="mx-auto size-24" />
              <p className="font-display text-7xl font-bold">Names are drawn!</p>
              <p className="mt-4 text-3xl font-bold">
                {complete} of {players.length} wishlists complete
              </p>
            </div>
          )}
        </section>
        <section>
          <p className="mb-5 font-display text-3xl font-semibold">
            {players.length} here <span className="font-hand text-ink-soft">and counting…</span>
          </p>
          <div className="grid grid-cols-3 gap-5 xl:grid-cols-4">
            <AnimatePresence>
              {players.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 16 }}
                  className="flex flex-col items-center"
                >
                  <Avatar id={p.avatar} size={120} />
                  <p className="mt-2 max-w-full truncate font-display text-2xl font-semibold">{p.name}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </div>
      <p className="mt-6 flex items-center gap-2 text-lg font-bold text-ink-soft">
        <CalendarDays className="size-5" /> Wishlists due {fmtDate(ROOM.wishlistDue, true)} · Exchange {fmtDate(ROOM.exchangeDate)}
        <Link2 className="ml-4 size-5" /> partyroom.app
      </p>
    </main>
  );
}

export default function HostPage() {
  return (
    <Suspense>
      <HostDashboard />
    </Suspense>
  );
}
