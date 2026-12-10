"use client";

import { motion } from "framer-motion";
import { Gamepad2, LockKeyhole, Tv, UserPlus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useSyncExternalStore } from "react";
import { Confetti, CopyButton, Sticker } from "@/components/ui";
import { play } from "@/lib/client/sound";

/**
 * "Your room is ready" after creating (or copying) a room.
 *
 * The host link is the only way back to the controls, so instead of a warning
 * and a checkbox we make saving it the natural next step: on a laptop, scan the
 * QR to put the controls on your phone, and this screen becomes the TV. On a
 * phone, open the controls right here and put the TV on another screen later.
 */
const noSubscribe = () => () => {};

export function SaveHostLinkSheet({
  hostToken,
  code,
  title,
  intro,
  onOpen,
}: {
  hostToken: string | null;
  /** Room code, for the guests' join link. */
  code?: string | null;
  title?: string;
  intro?: string;
  /** Open the host controls on this device. */
  onOpen: (hostToken: string) => void;
}) {
  const t = useTranslations("ready");
  const open = !!hostToken;
  // Read the origin without touching window during a server render.
  const origin = useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => "",
  );

  useEffect(() => {
    if (open) play("tada");
  }, [open]);

  if (!hostToken || !origin) return null;
  const hostLink = `${origin}/h/${hostToken}`;
  const tvHref = `/h/${hostToken}/tv`;
  const joinUrl = code ? `${origin}/j/${code}` : null;

  return (
    <motion.div
      role="dialog"
      aria-modal
      aria-labelledby="ready-title"
      className="paper fixed inset-0 z-[60] overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <Confetti active count={70} />
      <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-4 py-8 md:px-8">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="mb-6 text-center md:mb-8">
          <Sticker tilt={-4} className="text-xl">
            {t("sticker")}
          </Sticker>
          <h1 id="ready-title" className="mt-3 font-display text-4xl font-bold md:text-6xl">
            {title ?? t("title")}
          </h1>
          <p className="mt-2 font-semibold text-ink-soft md:text-lg">{intro ?? t("intro")}</p>
        </motion.div>

        {/* The one thing to know, in one line, with the copy right there. */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 18, delay: 0.08 }}
          className="mx-auto flex w-full max-w-xl flex-wrap items-center gap-3 rounded-2xl border-[3px] border-edge bg-butter px-4 py-3 shadow-pop-sm"
        >
          <LockKeyhole className="size-6 shrink-0" strokeWidth={2.5} />
          <p className="min-w-48 flex-1 font-bold">{t("banner")}</p>
          <CopyButton text={hostLink} label={t("copy")} className="btn btn-sm btn-dark shrink-0" />
        </motion.div>

        {joinUrl && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 240, damping: 18, delay: 0.12 }}
            className="mx-auto mt-3 flex w-full max-w-xl flex-wrap items-center gap-3 rounded-2xl border-[3px] border-edge bg-white px-4 py-3 shadow-pop-sm"
          >
            <UserPlus className="size-6 shrink-0" strokeWidth={2.5} />
            <div className="min-w-48 flex-1">
              <p className="font-bold">{t("inviteTitle")}</p>
              <p className="truncate text-sm font-semibold text-ink-soft">{joinUrl.replace(/^https?:\/\//, "")}</p>
            </div>
            <CopyButton text={joinUrl} label={t("inviteCopy")} className="btn btn-sm shrink-0" />
          </motion.div>
        )}

        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 18, delay: 0.16 }}
          className="mx-auto mt-6 grid w-full max-w-xl gap-3"
        >
          {/* Laptop: this screen becomes the TV. Phone: this screen is the controls. */}
          <Link href={tvHref} className="btn btn-primary hidden h-auto flex-col items-start gap-1 px-6 py-5 text-left md:flex">
            <span className="flex items-center gap-2 text-2xl">
              <Tv className="size-7" strokeWidth={2.5} /> {t("tvTitle")}
            </span>
            <span className="text-base font-semibold opacity-90">{t("tvBody")}</span>
          </Link>
          <button type="button" className="btn hidden md:flex" onClick={() => onOpen(hostToken)}>
            <Gamepad2 className="size-5" strokeWidth={2.5} /> {t("controlsHere")}
          </button>
          <button type="button" className="btn btn-primary h-16 text-xl md:hidden" onClick={() => onOpen(hostToken)}>
            <Gamepad2 className="size-6" strokeWidth={2.5} /> {t("openControls")}
          </button>
          <Link href={tvHref} className="btn md:hidden">
            <Tv className="size-5" strokeWidth={2.5} /> {t("tvHere")}
          </Link>
          <p className="text-center text-sm font-semibold text-ink-soft">{t("tvLater")}</p>
        </motion.div>
      </div>
    </motion.div>
  );
}
