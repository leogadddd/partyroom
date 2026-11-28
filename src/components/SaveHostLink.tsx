"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CopyButton, Doodle, Sheet, Sticker } from "@/components/ui";

/** Non-dismissible "save your host link" step after a room is created. */
export function SaveHostLinkSheet({ hostToken, title, intro, onOpen }: { hostToken: string | null; title?: string; intro?: string; onOpen: (hostToken: string) => void }) {
  const t = useTranslations("create");
  const [saved, setSaved] = useState(false);
  const hostLink = hostToken ? `${window.location.origin}/h/${hostToken}` : "";

  return (
    <Sheet open={!!hostToken} onClose={() => {}} dismissible={false} title={title ?? t("saveTitle")}>
      {intro && <p className="mb-3 font-semibold">{intro}</p>}
      <div className="relative mb-4 flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-cherry p-3 text-white">
        <AlertTriangle className="size-7 shrink-0" strokeWidth={2.5} />
        <p className="font-bold">{t("saveWarning")}</p>
      </div>
      <div className="relative rounded-2xl border-[3px] border-ink bg-white p-3">
        <Doodle kind="sparkle" color="#ffd43b" className="absolute -top-3 -left-3 size-7" />
        <p className="font-mono text-sm break-all">{hostLink}</p>
        <div className="mt-3 flex gap-2">
          <CopyButton text={hostLink} label={t("copyHostLink")} className="btn btn-sm btn-dark flex-1" />
          <button type="button" className="btn btn-sm flex-1" onClick={() => navigator.share?.({ title: t("shareTitle"), url: hostLink }).catch(() => {})}>
            {t("sendToMyself")}
          </button>
        </div>
      </div>
      <label className="mt-4 flex cursor-pointer items-center gap-3 font-bold">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-6 accent-orange" />
        {t("savedCheck")}
      </label>
      <button className="btn btn-primary mt-4 w-full" disabled={!saved} onClick={() => hostToken && onOpen(hostToken)}>
        {t("openRoom")}
      </button>
      <div className="mt-3 text-center">
        <Sticker tilt={-3} color="bg-lilac">
          {t("bookmark")}
        </Sticker>
      </div>
    </Sheet>
  );
}
