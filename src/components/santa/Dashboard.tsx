"use client";

import { motion } from "framer-motion";
import { CalendarDays, Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatDay, formatDue } from "@/components/santa/HostSetup";
import { LIMITS } from "@/lib/santa";
import type { HostPlayer, RoomSettings } from "@/lib/types";

const DAY = 86_400_000;

/** Whole days from today (local) to a calendar day or a moment; negative once passed. */
function daysUntil(target: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = new Date(target);
  t.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - today.getTime()) / DAY);
}

function Countdown({ icon, label, days, when }: { icon: React.ReactNode; label: string; days: number; when: string }) {
  const t = useTranslations("dashboard");
  return (
    <div className="min-w-0 rounded-xl border-2 border-edge bg-white p-2">
      <p className="flex items-center gap-1 text-xs font-bold text-ink-soft">
        {icon} {label}
      </p>
      <p className="font-display text-lg leading-tight font-semibold">{days < 0 ? t("passed") : t("days", { count: days })}</p>
      <p className="truncate text-xs font-semibold text-ink-soft">{when}</p>
    </div>
  );
}

/** "7 of 10 wishlists complete", a progress bar, and countdowns to the due date and exchange. */
export function WishlistProgress({ players, settings }: { players: HostPlayer[]; settings: RoomSettings }) {
  const t = useTranslations("dashboard");
  const done = players.filter((p) => p.wishlistCount >= LIMITS.wishes).length;
  const total = players.length;
  const pct = total ? (done / total) * 100 : 0;

  return (
    <section className="card bg-butter p-4">
      <p className="label">{t("title")}</p>
      <p className="font-display text-3xl font-bold">{t("complete", { done, total })}</p>
      <div className="mt-2 h-4 overflow-hidden rounded-full border-[3px] border-edge bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <motion.div className="h-full bg-orange" initial={false} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      </div>
      {(settings.wishlistDue || settings.exchangeDate) && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {settings.wishlistDue && (
            <Countdown icon={<Clock className="size-3.5" />} label={t("countdownDue")} days={daysUntil(new Date(settings.wishlistDue))} when={formatDue(settings.wishlistDue)} />
          )}
          {settings.exchangeDate && (
            <Countdown
              icon={<CalendarDays className="size-3.5" />}
              label={t("countdownExchange")}
              days={daysUntil(new Date(`${settings.exchangeDate}T12:00:00`))}
              when={formatDay(settings.exchangeDate)}
            />
          )}
        </div>
      )}
    </section>
  );
}
