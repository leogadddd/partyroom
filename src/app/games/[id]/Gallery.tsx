"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Sheet } from "@/components/ui";
import type { GameId } from "@/lib/games";
import { GUIDES, shotSrc } from "@/lib/guides";

/** A swipeable strip of real screenshots; tap one to see it large. */
export function Gallery({ game }: { game: GameId }) {
  const t = useTranslations("guide");
  const [open, setOpen] = useState<number | null>(null);
  const n = GUIDES[game].steps;
  return (
    <>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6 [scrollbar-width:none] md:mx-0 md:px-0">
        {Array.from({ length: n }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(i + 1)}
            className="lift shrink-0 snap-start overflow-hidden rounded-[26px] border-[4px] border-edge bg-ink p-1.5 shadow-pop"
            style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg` }}
            aria-label={t(`${game}.steps.${i + 1}.t`)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shotSrc(game, i + 1)} alt={t(`${game}.steps.${i + 1}.t`)} loading="lazy" width={600} height={1300} className="h-[22rem] w-auto rounded-[18px] object-cover object-top md:h-[26rem]" />
          </button>
        ))}
      </div>
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open ? t(`${game}.steps.${open}.t`) : undefined}>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shotSrc(game, open)} alt="" className="mx-auto max-h-[70dvh] w-auto rounded-[20px] border-[3px] border-edge" />
        )}
      </Sheet>
    </>
  );
}
