"use client";

import { Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Suspense } from "react";
import { Avatar } from "@/components/avatars";
import { Doodle, Sticker, TopBar } from "@/components/ui";
import { fmtDate, money, PLAYERS, playerLink, ROOM } from "@/lib/mock";

/** Printable card for a manual player with no phone. */
function PrintCard() {
  const id = useSearchParams().get("id");
  const p = PLAYERS.find((x) => x.id === id) ?? PLAYERS[6];
  const link = playerLink(p.id);

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16">
      <div className="no-print">
        <TopBar back="/mockups/host" title="Print card" right={<button className="btn btn-sm btn-primary" onClick={() => window.print()}><Printer className="size-4" /> Print</button>} />
      </div>

      <article className="relative mt-4 overflow-hidden rounded-[28px] border-[3px] border-edge bg-white p-7 shadow-pop-lg print:shadow-none">
        <Doodle kind="star" color="#ffd43b" className="absolute top-5 right-6 size-12 rotate-12" />
        <Doodle kind="squiggle" color="#4169f0" className="absolute bottom-5 left-6 h-6 w-28" />
        <p className="font-hand text-2xl">you&apos;re invited to</p>
        <h1 className="font-display text-4xl leading-tight font-bold">{ROOM.eventName}</h1>
        <div className="mt-6 flex items-center gap-6">
          <div className="rounded-2xl border-[3px] border-edge p-3">
            <QRCodeSVG value={link} size={168} fgColor="#231b16" />
          </div>
          <div>
            <Avatar id={p.avatar} size={72} />
            <p className="mt-2 font-display text-3xl font-bold">{p.name}</p>
            <p className="font-semibold">Scan to see who you&apos;re shopping for and fill your wishlist.</p>
          </div>
        </div>
        <p className="mt-6 rounded-xl bg-cream px-3 py-2 font-mono text-sm break-all">{link.replace("https://", "")}</p>
        <div className="mt-5 flex flex-wrap gap-2 font-bold">
          <span className="chip bg-mint">{money(ROOM.budget)} max</span>
          <span className="chip bg-peach">Exchange {fmtDate(ROOM.exchangeDate)}</span>
        </div>
        <div className="mt-6 text-right">
          <Sticker tilt={-4} color="bg-pink">
            keep this card secret!
          </Sticker>
        </div>
      </article>
    </main>
  );
}

export default function PrintPage() {
  return (
    <Suspense>
      <PrintCard />
    </Suspense>
  );
}
