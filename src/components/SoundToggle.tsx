"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted } from "@/lib/client/sound";

export function SoundToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("common");
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  const label = muted ? t("soundOn") : t("soundOff");
  return (
    <button type="button" onClick={() => setMuted(!muted)} className={`icon-btn ${className}`} aria-label={label} title={label} aria-pressed={muted}>
      {muted ? <VolumeX className="size-5" strokeWidth={2.5} /> : <Volume2 className="size-5" strokeWidth={2.5} />}
    </button>
  );
}
