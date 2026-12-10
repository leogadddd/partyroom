"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Copy, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { SoundToggle } from "@/components/SoundToggle";
import { ThemeToggle } from "@/components/ThemeToggle";

/* ---------- hand-drawn doodles (sticker accents) ---------- */

export function Doodle({
  kind,
  className = "",
  color = "currentColor",
}: {
  kind: "star" | "squiggle" | "burst" | "underline" | "sparkle" | "arrow";
  className?: string;
  color?: string;
}) {
  const common = { stroke: color, strokeWidth: 4, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "star":
      return (
        <svg viewBox="0 0 60 60" className={className} aria-hidden>
          <path d="M30 6 L36 23 L54 24 L40 35 L45 53 L30 43 L15 53 L20 35 L6 24 L24 23 Z" {...common} fill={color} fillOpacity={0.9} />
        </svg>
      );
    case "squiggle":
      return (
        <svg viewBox="0 0 120 30" className={className} aria-hidden>
          <path d="M4 18 q10 -14 20 0 t20 0 t20 0 t20 0 t20 0 t12 -2" {...common} />
        </svg>
      );
    case "underline":
      return (
        <svg viewBox="0 0 200 20" className={className} preserveAspectRatio="none" aria-hidden>
          <path d="M4 14 C50 4 120 4 196 10" {...common} strokeWidth={6} />
        </svg>
      );
    case "burst":
      return (
        <svg viewBox="0 0 60 60" className={className} aria-hidden>
          <path d="M30 4v12 M30 44v12 M4 30h12 M44 30h12 M12 12l8 8 M40 40l8 8 M48 12l-8 8 M12 48l8 -8" {...common} />
        </svg>
      );
    case "sparkle":
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden>
          <path d="M20 4 Q22 18 36 20 Q22 22 20 36 Q18 22 4 20 Q18 18 20 4Z" fill={color} />
        </svg>
      );
    case "arrow":
      return (
        <svg viewBox="0 0 80 30" className={className} aria-hidden>
          <path d="M4 18 C24 6 46 26 70 14 M60 6 l11 8 -10 9" {...common} />
        </svg>
      );
  }
}

export function Sticker({ children, className = "", tilt = -4, color = "bg-sun" }: { children: ReactNode; className?: string; tilt?: number; color?: string }) {
  return (
    <span className={`sticker ${color} ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </span>
  );
}

/* ---------- layout ---------- */

/** `toggles={false}` drops the sound and theme buttons (pages that keep them in their own settings sheet). */
/**
 * The app's top bar. The title is centred between the two sides and shortens
 * with "…" rather than overlapping crowded buttons; screens with the same
 * buttons (like a wizard's steps) keep it in exactly the same place. `onBack` is for in-page steps
 * (wizards) that go back without leaving the page.
 */
export function TopBar({
  title,
  back,
  onBack,
  right,
  toggles = true,
}: {
  title?: ReactNode;
  back?: string;
  onBack?: () => void;
  right?: ReactNode;
  toggles?: boolean;
}) {
  const t = useTranslations("common");
  const backIcon = <ArrowLeft className="size-5" strokeWidth={2.75} />;
  return (
    <header className="grid shrink-0 grid-cols-[max-content_minmax(0,1fr)_max-content] items-center gap-3 py-4">
      <div className="flex min-w-0 items-center justify-start">
        {onBack ? (
          <button type="button" onClick={onBack} className="icon-btn" aria-label={t("back")}>
            {backIcon}
          </button>
        ) : back ? (
          <Link href={back} className="icon-btn" aria-label={t("back")}>
            {backIcon}
          </Link>
        ) : (
          // On phones the page title needs the room more than the logo does.
          <Link href="/" className={`shrink-0 font-display text-2xl font-bold tracking-tight ${title ? "hidden sm:inline" : ""}`}>
            {t("brand")}
            <span className="text-orange">.</span>
          </Link>
        )}
      </div>
      <h1 className="min-w-0 truncate text-center font-display text-xl font-semibold">{title}</h1>
      <div className="flex min-w-0 items-center justify-end gap-2">
        {toggles && (
          <>
            <SoundToggle className="size-10 sm:size-12" />
            <ThemeToggle className="size-10 sm:size-12" />
          </>
        )}
        {right}
      </div>
    </header>
  );
}

const WIDTHS = {
  sm: "max-w-md md:max-w-lg",
  md: "max-w-md md:max-w-3xl",
  lg: "max-w-md md:max-w-3xl lg:max-w-6xl",
} as const;

/** Page container: phone-first, widening on tablets and desktops. */
/**
 * `fit` makes the screen exactly one screen tall with no page scroll: lay the
 * content out in a column and let a single area flex (or scroll inside itself).
 * If a short screen still can't fit it all, the page scrolls rather than clipping.
 */
export function Phone({ children, className = "", size = "sm", fit = false }: { children: ReactNode; className?: string; size?: keyof typeof WIDTHS; fit?: boolean }) {
  return (
    <main className={`mx-auto w-full px-4 md:px-8 ${fit ? "flex h-dvh flex-col overflow-x-hidden overflow-y-auto pb-4" : "flex-1 pb-28"} ${WIDTHS[size]} ${className}`}>{children}</main>
  );
}

/** Hand-drawn shapes drifting slowly. `screen` pins them to the whole viewport, behind every page (the root layout does this). */
export function FloatingDoodles({ className = "", screen = false }: { className?: string; screen?: boolean }) {
  const items: { kind: Parameters<typeof Doodle>[0]["kind"]; color: string; pos: string; size: string; d: number; r: number }[] = [
    { kind: "star", color: "#4169f0", pos: "top-[12%] left-[4%]", size: "size-10", d: 8, r: 12 },
    { kind: "sparkle", color: "#ffd43b", pos: "top-[30%] right-[6%]", size: "size-9", d: 6, r: 0 },
    { kind: "burst", color: "#ff962e", pos: "top-[58%] left-[7%]", size: "size-9", d: 9, r: -8 },
    { kind: "squiggle", color: "#f0475b", pos: "top-[78%] right-[10%]", size: "w-24", d: 10, r: 6 },
    { kind: "star", color: "#2fa36b", pos: "top-[88%] left-[30%]", size: "size-8", d: 7, r: -14 },
    { kind: "sparkle", color: "#dccbfb", pos: "top-[6%] right-[30%]", size: "size-7", d: 5, r: 0 },
  ];
  return (
    <div className={`pointer-events-none inset-0 -z-10 overflow-hidden ${screen ? "fixed opacity-50 md:opacity-100" : "absolute hidden md:block"} ${className}`} aria-hidden>
      {items.map((it, i) => (
        <span key={i} className={`pr-float absolute ${it.pos}`} style={{ ["--d" as string]: `${it.d}s`, ["--delay" as string]: `-${i * 1.3}s`, ["--r" as string]: `${it.r}deg` }}>
          <Doodle kind={it.kind} color={it.color} className={it.size} />
        </span>
      ))}
    </div>
  );
}

/* ---------- modal / sheet ---------- */

export function Sheet({
  open,
  onClose,
  title,
  children,
  dismissible = true,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  dismissible?: boolean;
  /** lg: a wider sheet for pickers that need room. */
  size?: "md" | "lg";
}) {
  const t = useTranslations("common");
  useEffect(() => {
    if (!open || !dismissible) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, dismissible]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button className="absolute inset-0 bg-ink/40" aria-label={t("close")} onClick={dismissible ? onClose : undefined} tabIndex={dismissible ? 0 : -1} />
          <motion.div
            role="dialog"
            aria-modal
            className={`card relative m-3 max-h-[88dvh] w-full ${size === "lg" ? "max-w-3xl sm:p-7" : "max-w-md"} overflow-y-auto bg-cream p-5`}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 320 }}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              {dismissible && (
                <button className="icon-btn size-10" onClick={onClose} aria-label={t("close")}>
                  <X className="size-5" strokeWidth={2.75} />
                </button>
              )}
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- copy button + toast ---------- */

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 1800);
    return () => clearTimeout(t);
  }, [msg]);
  const node = (
    <AnimatePresence>
      {msg && (
        <motion.div
          className="fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit rounded-full border-[3px] border-edge bg-ink px-5 py-2.5 font-display font-semibold text-white shadow-pop"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          role="status"
        >
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show: setMsg, node };
}

export function CopyButton({
  text,
  label,
  className = "btn btn-sm",
  onCopied,
  ariaLabel,
}: {
  text: string;
  label?: string;
  className?: string;
  onCopied?: () => void;
  ariaLabel?: string;
}) {
  const t = useTranslations("common");
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {}
        setDone(true);
        onCopied?.();
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="size-4" strokeWidth={3} /> : <Copy className="size-4" strokeWidth={2.5} />}
      {done ? (label === "" ? null : t("copied")) : (label ?? t("copyLink"))}
    </button>
  );
}

/* ---------- confetti ---------- */

const CONFETTI_COLORS = ["#ff962e", "#4169f0", "#ffd43b", "#f0475b", "#2fa36b", "#dccbfb", "#fbc9d6"];

export function Confetti({ count = 60, active }: { count?: number; active: boolean }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random() * 100,
      d: 1.6 + Math.random() * 1.6,
      delay: Math.random() * 0.4,
      rot: Math.random() * 720 - 360,
      c: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 6 + Math.random() * 8,
      round: Math.random() > 0.6,
    })),
  );
  if (!active) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 border-2 border-edge"
          style={{ left: `${p.x}%`, width: p.w, height: p.round ? p.w : p.w * 0.5, background: p.c, borderRadius: p.round ? 999 : 2 }}
          initial={{ y: -30, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", rotate: p.rot, opacity: [1, 1, 0.8] }}
          transition={{ duration: p.d, delay: p.delay, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

/* ---------- small helpers ---------- */

export function ProgressDots({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${value} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`size-3 rounded-full border-2 border-edge ${i < value ? "bg-leaf" : "bg-white"}`} />
      ))}
    </span>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full border-[3px] border-edge transition-colors ${on ? "bg-leaf" : "bg-white"}`}
    >
      <motion.span layout className={`absolute top-0.5 size-5 rounded-full border-2 border-edge bg-white ${on ? "right-0.5" : "left-0.5"}`} />
    </button>
  );
}
