"use client";

import { useState } from "react";
import { Avatar, AVATAR_IDS } from "@/components/avatars";
import { LOOK_IDS, LOOKS, type LookId } from "@/components/avatar-looks";
import { Phone, TopBar } from "@/components/ui";

const GUESTS: [string, string][] = [
  ["Mia", "bunny"],
  ["Ben", "fox"],
  ["Ana", "santa"],
  ["Leo", "frog"],
  ["Zoe", "panda"],
];

function LookSection({ id }: { id: LookId }) {
  const lk = LOOKS[id];
  return (
    <section id={id} className="card mb-8 scroll-mt-6 p-4 md:p-6">
      <div className="mb-4 flex items-center gap-4">
        <Avatar id="santa" size={96} look={id} bob />
        <div>
          <h2 className="font-display text-2xl font-semibold">{lk.name}</h2>
          <p className="font-semibold text-ink-soft">{lk.blurb}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {AVATAR_IDS.map((a) => (
          <Avatar key={a} id={a} size={64} look={id} />
        ))}
      </div>

      <p className="label mt-6">In a lobby (40px)</p>
      <div className="flex flex-wrap gap-3">
        {GUESTS.map(([name, a]) => (
          <span key={name} className="chip flex items-center gap-2 py-1 pr-3 pl-1">
            <Avatar id={a} size={40} look={id} />
            <span className="font-bold">{name}</span>
          </span>
        ))}
      </div>

      <p className="label mt-6">On colour tiles (no tile)</p>
      <div className="flex flex-wrap gap-3">
        {(["bg-pink", "bg-butter", "bg-sky", "bg-mint"] as const).map((bg, i) => (
          <div key={bg} className={`tile ${bg} p-2`}>
            <Avatar id={["santa", "hamster", "penguin", "frog"][i]} size={64} tile={false} look={id} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function AvatarLooks() {
  const [solo, setSolo] = useState<LookId | null>(null);
  const shown = solo ? [solo] : LOOK_IDS;
  return (
    <Phone size="lg">
      <TopBar back="/mockups" title="Avatar looks" />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className={`btn btn-sm ${solo === null ? "btn-dark" : ""}`} onClick={() => setSolo(null)}>
          All
        </button>
        {LOOK_IDS.map((l) => (
          <button key={l} className={`btn btn-sm ${solo === l ? "btn-dark" : ""}`} onClick={() => setSolo(l)}>
            {LOOKS[l].name}
          </button>
        ))}
      </div>

      <section className="card mb-8 p-4 md:p-6">
        <h2 className="mb-3 font-display text-xl font-semibold">Side by side</h2>
        <div className="grid grid-cols-5 gap-2 text-center">
          {LOOK_IDS.map((l) => (
            <p key={l} className="font-display font-semibold">{LOOKS[l].name}</p>
          ))}
          {["bear", "cat", "reindeer", "elf", "lion", "polarbear"].flatMap((a) =>
            LOOK_IDS.map((l) => (
              <div key={a + l} className="flex justify-center">
                <Avatar id={a} size={72} look={l} />
              </div>
            )),
          )}
        </div>
      </section>

      {shown.map((l) => (
        <LookSection key={l} id={l} />
      ))}
    </Phone>
  );
}
