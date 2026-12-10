"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CircleHelp, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Doodle } from "@/components/ui";
import { GAMES, type GameId } from "@/lib/games";
import { GUIDES, shotSrc } from "@/lib/guides";

/**
 * Step-by-step tutorial: a real screenshot per step with a short caption.
 * Swipe, tap the dots, or use Back / Next. Used on game pages and behind the
 * "?" button inside each game.
 */
export function Tutorial({ game, onDone }: { game: GameId; onDone?: () => void }) {
  const t = useTranslations("guide");
  const tp = useTranslations("gamePage");
  const { steps } = GUIDES[game];
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const go = (n: number) => {
    if (n < 0 || n >= steps) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };
  const last = i === steps - 1;

  return (
    <div className="flex flex-col items-center">
      {/* Capped to about half the screen, so picture, caption and buttons fit without scrolling. */}
      <div className="relative w-full overflow-hidden" style={{ height: "min(50dvh, 520px)" }}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.figure
            key={i}
            custom={dir}
            initial={{ x: `${dir * 60}%`, opacity: 0, rotate: dir * 4 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: `${dir * -60}%`, opacity: 0, rotate: dir * -4 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) go(i + 1);
              else if (info.offset.x > 50) go(i - 1);
            }}
            className="absolute inset-0 flex cursor-grab justify-center active:cursor-grabbing"
          >
            {/* A phone-shaped frame around the real screenshot. */}
            <div className="relative h-full overflow-hidden rounded-[28px] border-[4px] border-edge bg-ink p-1.5 shadow-pop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shotSrc(game, i + 1)} alt={t(`${game}.steps.${i + 1}.t`)} draggable={false} className="h-full w-auto rounded-[20px] object-cover object-top select-none" />
              <span className="absolute top-3 left-3 flex size-9 items-center justify-center rounded-full border-[3px] border-edge bg-orange font-display text-lg font-bold text-white">{i + 1}</span>
            </div>
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="mt-4 min-h-24 text-center" aria-live="polite">
        <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">{tp("stepOf", { n: i + 1, total: steps })}</p>
        <p className="font-display text-2xl font-bold">{t(`${game}.steps.${i + 1}.t`)}</p>
        <p className="mx-auto max-w-sm font-semibold text-ink-soft">{t(`${game}.steps.${i + 1}.b`)}</p>
      </div>

      <div className="mt-3 flex items-center gap-1.5" role="tablist">
        {Array.from({ length: steps }, (_, n) => (
          <button
            key={n}
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={tp("stepOf", { n: n + 1, total: steps })}
            onClick={() => go(n)}
            className={`h-2.5 rounded-full border-2 border-edge transition-all ${n === i ? "w-7 bg-orange" : "w-2.5 bg-white"}`}
          />
        ))}
      </div>

      <div className="mt-4 grid w-full grid-cols-2 gap-3">
        <button type="button" className="btn" disabled={i === 0} onClick={() => go(i - 1)}>
          <ArrowLeft className="size-5" strokeWidth={2.75} /> {tp("prev")}
        </button>
        {last && onDone ? (
          <button type="button" className="btn btn-primary" onClick={onDone}>
            <Check className="size-5" strokeWidth={3} /> {tp("done")}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={last} onClick={() => go(i + 1)}>
            {tp("next")} <ArrowRight className="size-5" strokeWidth={2.75} />
          </button>
        )}
      </div>
    </div>
  );
}

/** The "?" inside a game: opens the tutorial as its own dialog. */
export function TutorialButton({ game, className = "" }: { game: GameId; className?: string }) {
  const tp = useTranslations("gamePage");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`icon-btn size-10 sm:size-12 ${className}`} onClick={() => setOpen(true)} aria-label={tp("help")} title={tp("help")}>
        <CircleHelp className="size-5" strokeWidth={2.5} />
      </button>
      <AnimatePresence>{open && <TutorialDialog game={game} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

/**
 * The in-game tutorial: the game's colour up top with the real screen in a phone
 * frame, the words and buttons below. Side by side on wider screens.
 * Swipe, arrow keys, the progress bar or the buttons move between steps.
 */
function TutorialDialog({ game, onClose }: { game: GameId; onClose: () => void }) {
  const t = useTranslations("guide");
  const tp = useTranslations("gamePage");
  const tg = useTranslations("games");
  const tc = useTranslations("common");
  const g = GAMES.find((x) => x.id === game)!;
  const { steps } = GUIDES[game];
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const last = i === steps - 1;
  const go = (n: number) => {
    if (n < 0 || n >= steps) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="absolute inset-0 bg-ink/50" aria-label={tc("close")} onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal
        aria-labelledby="tutorial-title"
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 300 }}
        className="relative flex h-[min(94dvh,760px)] w-full flex-col overflow-hidden rounded-t-[28px] border-[3px] border-b-0 border-edge bg-cream shadow-pop-lg sm:h-[min(88dvh,620px)] sm:max-w-3xl sm:flex-row sm:rounded-[28px] sm:border-b-[3px]"
      >
        {/* The picture side, in the game's colour. */}
        <div className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-6 pt-14 pb-4 sm:w-[45%] sm:flex-none sm:py-8 ${g.tile}`}>
          <Doodle kind="sparkle" color="#fff" className="pr-float absolute top-16 left-5 size-8" />
          <Doodle kind="star" color="#ffd43b" className="pr-float absolute right-6 bottom-6 size-10" />
          <div className="absolute top-3 left-4 flex items-center gap-2">
            <Avatar id={g.avatar} size={36} tile={false} alive={false} />
            <span className="font-display text-lg font-bold">{tg(`${game}.name`)}</span>
          </div>
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={i}
              custom={dir}
              initial={{ x: dir * 160, opacity: 0, rotate: dir * 8 }}
              animate={{ x: 0, opacity: 1, rotate: -2 }}
              exit={{ x: dir * -160, opacity: 0, rotate: dir * -8 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.4}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) go(i + 1);
                else if (info.offset.x > 50) go(i - 1);
              }}
              className="relative h-full max-h-[460px] cursor-grab active:cursor-grabbing"
            >
              <div className="h-full overflow-hidden rounded-[26px] border-[4px] border-edge bg-ink p-1.5 shadow-pop">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shotSrc(game, i + 1)} alt={t(`${game}.steps.${i + 1}.t`)} draggable={false} className="h-full w-auto rounded-[19px] object-cover object-top select-none" />
              </div>
              <span className="absolute -top-3 -left-3 flex size-11 items-center justify-center rounded-full border-[3px] border-edge bg-orange font-display text-xl font-bold text-white shadow-pop-sm">
                {i + 1}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* The words side. */}
        <div className="flex shrink-0 flex-col p-5 sm:flex-1 sm:p-8">
          <p id="tutorial-title" className="label">
            {tp("help")}
          </p>
          <div className="mt-1 min-h-28 sm:flex-1" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={i} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.15 }}>
                <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">{tp("stepOf", { n: i + 1, total: steps })}</p>
                <h2 className="mt-1 font-display text-3xl leading-tight font-bold sm:text-4xl">{t(`${game}.steps.${i + 1}.t`)}</h2>
                <p className="mt-2 text-lg font-semibold text-ink-soft">{t(`${game}.steps.${i + 1}.b`)}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Progress: one segment per step, tap to jump. */}
          <div className="mt-4 flex gap-1.5" role="tablist">
            {Array.from({ length: steps }, (_, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === i}
                aria-label={tp("stepOf", { n: n + 1, total: steps })}
                onClick={() => go(n)}
                className={`h-2.5 flex-1 rounded-full border-2 border-edge transition-colors ${n <= i ? "bg-orange" : "bg-white"}`}
              />
            ))}
          </div>

          <div className="mt-4 grid grid-cols-[auto_1fr] gap-3">
            {i === 0 ? (
              <button type="button" className="btn px-5" onClick={onClose}>
                {tp("skip")}
              </button>
            ) : (
              <button type="button" className="btn px-4" onClick={() => go(i - 1)} aria-label={tp("prev")}>
                <ArrowLeft className="size-5" strokeWidth={2.75} />
              </button>
            )}
            {last ? (
              <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
                <Check className="size-5" strokeWidth={3} /> {tp("letsPlay")}
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => go(i + 1)} autoFocus>
                {tp("next")} <ArrowRight className="size-5" strokeWidth={2.75} />
              </button>
            )}
          </div>
        </div>

        <button type="button" className="icon-btn absolute top-3 right-3 z-10 size-10" onClick={onClose} aria-label={tc("close")}>
          <X className="size-5" strokeWidth={2.75} />
        </button>
      </motion.div>
    </motion.div>
  );
}
