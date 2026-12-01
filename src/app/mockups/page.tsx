"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Avatar, AVATAR_IDS, AVATARS } from "@/components/avatars";
import { Phone, Sticker, TopBar } from "@/components/ui";

const SCREENS: { group: string; items: [string, string, string][] }[] = [
  {
    group: "Platform",
    items: [
      ["Home", "/", "Game tiles, join by code, create"],
      ["Create room", "/create", "Pick game, name, save-your-host-link prompt"],
      ["Join flow", "/join", "Code → name (try “Ben”) → avatar"],
      ["Room ended", "/ended", "Expired link page"],
      ["Room ready", "/mockups/ready", "After creating: controls QR, start TV mode"],
      ["Avatar looks", "/mockups/avatars", "Five colour/finish variations to pick from"],
    ],
  },
  {
    group: "Secret Santa · host",
    items: [
      ["Host dashboard (lobby)", "/mockups/host", "Guests trickle in live; rules, manual players, draw"],
      ["Host dashboard (drawn)", "/mockups/host?stage=drawn", "After the draw"],
      ["TV mode", "/mockups/host?tv=1", "Wide layout, giant QR + code"],
      ["Print card", "/mockups/print?id=p7", "Card for someone without a phone"],
    ],
  },
  {
    group: "Secret Santa · player",
    items: [
      ["Just joined", "/mockups/player?stage=lobby&new=1", "Private-link warning, live lobby, wishlist"],
      ["Draw show", "/mockups/draw", "Full-screen draw every player sees: hat, gift, match"],
      ["Reveal", "/mockups/player?stage=drawn", "Tap the gift, hide toggle, match wishlist"],
      ["Match has no wishlist", "/mockups/player?stage=empty", "Empty-state for the Santa"],
      ["Wishlist locked", "/mockups/player?stage=locked", "After the due date"],
    ],
  },
];

export default function Mockups() {
  return (
    <Phone className="md:max-w-3xl">
      <TopBar back="/" title="All screens" />
      <p className="mb-6 font-semibold text-ink-soft">
        Design prototype with mock data. Home, create, join and the room lobby are now real; the Secret Santa screens below are still mockups.
      </p>

      {SCREENS.map((s) => (
        <section key={s.group} className="mb-8">
          <h2 className="mb-3 font-display text-xl font-semibold">{s.group}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {s.items.map(([name, href, blurb]) => (
              <Link key={href} href={href} className="card flex items-center gap-3 p-3.5 transition-transform active:translate-x-[3px] active:translate-y-[3px]">
                <div className="flex-1">
                  <p className="font-display text-lg font-semibold">{name}</p>
                  <p className="text-sm font-semibold text-ink-soft">{blurb}</p>
                </div>
                <ArrowRight className="size-5" strokeWidth={3} />
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="font-display text-xl font-semibold">Avatar pack</h2>
          <Sticker tilt={-4}>{AVATAR_IDS.length} friends</Sticker>
        </div>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {AVATAR_IDS.map((id) => (
            <div key={id} className="flex flex-col items-center">
              <Avatar id={id} size={80} className="!h-auto !w-full aspect-square" />
              <p className="mt-1 text-xs font-bold">{AVATARS[id].name}</p>
            </div>
          ))}
        </div>
      </section>
    </Phone>
  );
}
