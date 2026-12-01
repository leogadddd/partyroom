"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DrawShow } from "@/components/santa/DrawShow";
import { Phone, TopBar } from "@/components/ui";
import { PLAYERS } from "@/lib/mock";
import type { PublicPlayer } from "@/lib/types";

const players: PublicPlayer[] = PLAYERS.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, isManual: false, isHost: false }));

function Demo() {
  const gift = useSearchParams().get("gift") === "1";
  const [run, setRun] = useState(0);
  const [open, setOpen] = useState(true);
  return (
    <Phone>
      <TopBar back="/mockups" title="Draw show" />
      {open && <DrawShow key={run} players={players} match={players[2]} skipHat={gift} onClose={() => setOpen(false)} />}
      <button className="btn btn-primary mt-10 w-full" onClick={() => (setRun(run + 1), setOpen(true))}>
        Play it again
      </button>
    </Phone>
  );
}

export default function DrawDemo() {
  return (
    <Suspense>
      <Demo />
    </Suspense>
  );
}
