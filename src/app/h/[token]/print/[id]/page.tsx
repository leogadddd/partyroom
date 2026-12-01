"use client";

import { Printer } from "lucide-react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Loading, RoomEnded } from "@/components/RoomEnded";
import { formatDay } from "@/components/santa/HostSetup";
import { Doodle, Phone, Sticker, TopBar } from "@/components/ui";
import { api } from "@/lib/client/api";
import { formatMoney } from "@/lib/santa";
import type { HostView } from "@/lib/types";

/** Printable card for someone the host added by hand (no phone). */
function PrintCard() {
  const { token, id } = useParams<{ token: string; id: string }>();
  const t = useTranslations("setup");
  const [view, setView] = useState<HostView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<HostView>(`/api/h/${token}`).then((res) => (res.ok ? setView(res.data) : setError(res.error)));
  }, [token]);

  if (error === "room_ended") return <RoomEnded />;
  if (error) return <RoomEnded kind="missing" />;
  if (!view) return <Loading />;

  const p = view.players.find((x) => x.id === id);
  const s = view.room.settings;
  const link = p?.linkToken ? `${window.location.origin}/p/${p.linkToken}` : null;

  return (
    <Phone size="sm" className="pr-enter">
      <div className="no-print">
        <TopBar
          back={`/h/${token}`}
          title={t("printTitle")}
          right={
            p && (
              <button className="btn btn-sm btn-primary" onClick={() => window.print()}>
                <Printer className="size-4" /> {t("print")}
              </button>
            )
          }
        />
      </div>

      {!p || !link ? (
        <p className="mt-8 card p-5 font-bold">{t("printMissing")}</p>
      ) : (
        <article className="print-card relative mt-4 overflow-hidden rounded-[28px] border-[3px] border-edge bg-white p-7 shadow-pop-lg">
          <Doodle kind="star" color="#ffd43b" className="absolute top-5 right-6 size-12 rotate-12" />
          <Doodle kind="squiggle" color="#4169f0" className="absolute bottom-5 left-6 h-6 w-28" />
          <p className="font-hand text-2xl">{t("invited")}</p>
          <h1 className="font-display text-4xl leading-tight font-bold break-words">{view.room.eventName}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <div className="qr-paper rounded-2xl border-[3px] border-edge p-3">
              <QRCodeSVG value={link} size={168} fgColor="#231b16" />
            </div>
            <div className="min-w-[12rem] flex-1">
              <Avatar id={p.avatar} size={72} alive={false} />
              <p className="mt-2 font-display text-3xl font-bold break-words">{p.name}</p>
              <p className="font-semibold">{t("printScan")}</p>
            </div>
          </div>
          <p className="mt-6 rounded-xl bg-cream px-3 py-2 font-mono text-sm break-all">{link.replace(/^https?:\/\//, "")}</p>
          {(s.budget || s.exchangeDate) && (
            <div className="mt-5 flex flex-wrap gap-2 font-bold">
              {s.budget && <span className="chip bg-mint">{t("printBudget", { amount: formatMoney(s.budget) })}</span>}
              {s.exchangeDate && <span className="chip bg-peach">{t("printExchange", { date: formatDay(s.exchangeDate) })}</span>}
            </div>
          )}
          <div className="mt-6 text-right">
            <Sticker tilt={-4} color="bg-pink">
              {t("keepSecret")}
            </Sticker>
          </div>
        </article>
      )}
    </Phone>
  );
}

export default function PrintPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PrintCard />
    </Suspense>
  );
}
