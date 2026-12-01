"use client";

import { motion } from "framer-motion";
import { EyeOff, Gamepad2, Send, Smartphone, Tv } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useSyncExternalStore } from "react";
import { Confetti, CopyButton, Doodle, Sticker } from "@/components/ui";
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
  title,
  intro,
  onOpen,
}: {
  hostToken: string | null;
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
  const share = () => navigator.share?.({ title: t("shareTitle"), url: hostLink }).catch(() => {});

  return (
    <motion.div
      role="dialog"
      aria-modal
      aria-labelledby="ready-title"
      className="paper fixed inset-0 z-[60] overflow-y-auto"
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

        <div className="grid items-stretch gap-5 md:grid-cols-[1.1fr_1fr] md:gap-8">
          {/* Your controls: private */}
          <motion.section
            initial={{ y: 30, opacity: 0, rotate: -2 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 18, delay: 0.08 }}
            className="card relative bg-butter p-5 md:p-6"
          >
            <Doodle kind="sparkle" color="#ff962e" className="absolute -top-3 -right-3 size-8" />
            <div className="flex items-center gap-2">
              <Gamepad2 className="size-6" strokeWidth={2.5} />
              <h2 className="font-display text-2xl font-bold">{t("controlsTitle")}</h2>
            </div>

            {/* Desktop: scan to put the controls in your pocket. */}
            <div className="mt-4 hidden items-center gap-5 md:flex">
              <div className="qr-paper shrink-0 rounded-2xl border-[3px] border-edge p-2.5 shadow-pop-sm">
                <QRCodeSVG value={hostLink} size={148} fgColor="#231b16" />
              </div>
              <div>
                <p className="flex items-center gap-2 font-display text-xl leading-tight font-semibold">
                  <Smartphone className="size-5 shrink-0" strokeWidth={2.5} /> {t("scanTitle")}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink-soft">{t("scanBody")}</p>
              </div>
            </div>
            <p className="mt-2 font-semibold md:hidden">{t("phoneBody")}</p>

            <p className="mt-4 flex items-start gap-2 rounded-xl border-2 border-edge bg-cherry px-3 py-2 text-sm font-bold text-white">
              <EyeOff className="mt-0.5 size-4 shrink-0" strokeWidth={2.75} /> {t("caution")}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <CopyButton text={hostLink} label={t("copy")} className="btn btn-sm min-w-36 flex-1 whitespace-nowrap" />
              <button type="button" className="btn btn-sm min-w-36 flex-1 whitespace-nowrap" onClick={share}>
                <Send className="size-4" strokeWidth={2.5} /> {t("send")}
              </button>
            </div>
            <p className="mt-2 text-center text-xs font-bold text-ink-soft">{t("backup")}</p>
          </motion.section>

          {/* What next */}
          <motion.section
            initial={{ y: 30, opacity: 0, rotate: 2 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 18, delay: 0.16 }}
            className="flex flex-col justify-center gap-3"
          >
            {/* Laptop: this screen becomes the TV. */}
            <Link href={tvHref} className="btn btn-primary hidden h-auto flex-col items-start gap-1 px-6 py-5 text-left md:flex">
              <span className="flex items-center gap-2 text-2xl">
                <Tv className="size-7" strokeWidth={2.5} /> {t("tvTitle")}
              </span>
              <span className="text-base font-semibold opacity-90">{t("tvBody")}</span>
            </Link>
            <button type="button" className="btn hidden md:flex" onClick={() => onOpen(hostToken)}>
              <Gamepad2 className="size-5" strokeWidth={2.5} /> {t("controlsHere")}
            </button>

            {/* Phone: the controls are this screen. */}
            <button type="button" className="btn btn-primary h-16 text-xl md:hidden" onClick={() => onOpen(hostToken)}>
              <Gamepad2 className="size-6" strokeWidth={2.5} /> {t("openControls")}
            </button>
            <Link href={tvHref} className="btn md:hidden">
              <Tv className="size-5" strokeWidth={2.5} /> {t("tvHere")}
            </Link>
            <p className="text-center text-sm font-semibold text-ink-soft">{t("tvLater")}</p>
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}
