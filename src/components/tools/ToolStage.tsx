"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Confetti } from "@/components/ui";
import { play as sound } from "@/lib/client/sound";
import type { ToolPlay, ToolResult } from "@/lib/tools";

const SLICE_COLORS = ["#ff5d8f", "#ffd43b", "#4cc3ff", "#3ddc97", "#a98bff", "#ff962e", "#f0475b", "#2fa36b"];

/**
 * The big animated result for a quick tool. A play animates once, when its
 * sequence number is new to this screen; whatever was already showing when the
 * page opened is drawn in its final state (late joiners see the last result).
 */
export function ToolStage({ play, big = false, who }: { play: ToolPlay | null; big?: boolean; who?: (by: string) => string | null }) {
  const t = useTranslations("tools");
  // Whatever was showing when this screen opened doesn't animate.
  const [firstSeq] = useState(play?.seq ?? 0);
  const fresh = !!play && play.seq !== firstSeq;
  // Which play has finished its animation. Tracked per play, so a new one is never "landed" early.
  const [landedSeq, setLandedSeq] = useState(firstSeq);
  const landed = !fresh || landedSeq === play?.seq;

  const by = play && who ? who(play.by) : null;
  const done = () => {
    setLandedSeq(play?.seq ?? 0);
    sound("ding");
  };

  return (
    <div className={`relative flex flex-col items-center justify-center text-center ${big ? "min-h-[60vh]" : "min-h-72"}`}>
      {/* Mounted only when a result lands: it picks random pieces on mount, which a prerender can't do. */}
      {fresh && landed && <Confetti key={play?.seq} active count={big ? 90 : 50} />}
      {!play ? (
        <p className={`font-display font-semibold text-ink-soft ${big ? "text-5xl" : "text-2xl"}`}>{t("nothingYet")}</p>
      ) : (
        <div key={play.seq} className="flex w-full flex-col items-center">
          <Result result={play.result} big={big} animate={fresh} onLanded={done} />
          <motion.div className="mt-4 min-h-8" initial={{ opacity: 0 }} animate={{ opacity: landed ? 1 : 0 }}>
            <Headline result={play.result} big={big} />
            {by && <p className={`font-hand text-ink-soft ${big ? "text-3xl" : "text-lg"}`}>{t("by", { name: by })}</p>}
          </motion.div>
        </div>
      )}
    </div>
  );
}

function Headline({ result, big }: { result: ToolResult; big: boolean }) {
  const t = useTranslations("tools");
  const cls = `font-display font-bold ${big ? "text-7xl" : "text-4xl"}`;
  switch (result.tool) {
    case "coin":
      return <p className={cls}>{t(result.side)}</p>;
    case "dice":
      return result.rolls.length > 1 ? <p className={cls}>{t("total", { total: result.rolls.reduce((a, b) => a + b, 0) })}</p> : null;
    case "picker":
      return result.mode === "pick" ? <p className={`font-display font-semibold text-ink-soft ${big ? "text-3xl" : "text-lg"}`}>{t("pickedFrom", { count: result.pool.length })}</p> : null;
    case "wheel":
      return <p className={cls}>{result.slices[result.index]}</p>;
  }
}

function Result({ result, big, animate: anim, onLanded }: { result: ToolResult; big: boolean; animate: boolean; onLanded: () => void }) {
  switch (result.tool) {
    case "coin":
      return <Coin side={result.side} big={big} animate={anim} onLanded={onLanded} />;
    case "dice":
      return <Dice sides={result.sides} rolls={result.rolls} big={big} animate={anim} onLanded={onLanded} />;
    case "picker":
      return <Picker result={result} big={big} animate={anim} onLanded={onLanded} />;
    case "wheel":
      return <Wheel slices={result.slices} index={result.index} big={big} animate={anim} onLanded={onLanded} />;
  }
}

/* ---------- coin ---------- */

function Coin({ side, big, animate: anim, onLanded }: { side: "heads" | "tails"; big: boolean; animate: boolean; onLanded: () => void }) {
  const t = useTranslations("tools");
  const size = big ? 300 : 170;
  const end = 1800 + (side === "tails" ? 180 : 0);
  useEffect(() => {
    if (!anim) return;
    sound("flip");
    const t1 = setTimeout(onLanded, 1650);
    return () => clearTimeout(t1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const face = (back: boolean) => (
    <div
      className={`absolute inset-0 flex items-center justify-center rounded-full border-[5px] border-edge font-display font-bold shadow-[inset_0_-10px_0_rgba(0,0,0,0.12)] ${back ? "bg-sky" : "bg-sun"}`}
      style={{ backfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : undefined, fontSize: size * 0.22 }}
    >
      <span className="rounded-full border-[4px] border-dashed border-edge/40 px-[12%] py-[22%]">{back ? t("tailsShort") : t("headsShort")}</span>
    </div>
  );
  return (
    <div style={{ perspective: 900 }}>
      <motion.div
        className="relative"
        style={{ width: size, height: size, transformStyle: "preserve-3d" }}
        initial={anim ? { rotateY: 0, y: 0 } : false}
        animate={{ rotateY: end, y: anim ? [0, -size * 0.45, 0] : 0, scale: anim ? [1, 1.15, 1] : 1 }}
        transition={{ duration: anim ? 1.6 : 0, ease: [0.2, 0.7, 0.3, 1] }}
      >
        {face(false)}
        {face(true)}
      </motion.div>
    </div>
  );
}

/* ---------- dice ---------- */

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};

function Die({ value, sides, size }: { value: number; sides: number; size: number }) {
  return (
    <div className="relative rounded-[22%] border-[4px] border-edge shadow-pop" style={{ width: size, height: size, background: "#fffaf2" }}>
      {sides === 6 ? (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
          {PIPS[value]?.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={9} fill="#231b16" />
          ))}
        </svg>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center font-display font-bold text-[#231b16]" style={{ fontSize: size * 0.46 }}>
          {value}
        </span>
      )}
      {sides !== 6 && <span className="absolute right-[8%] bottom-[4%] font-bold text-[#231b16]/50" style={{ fontSize: size * 0.14 }}>d{sides}</span>}
    </div>
  );
}

function Dice({ sides, rolls, big, animate: anim, onLanded }: { sides: number; rolls: number[]; big: boolean; animate: boolean; onLanded: () => void }) {
  const size = (big ? 180 : 96) * (rolls.length > 3 ? 0.78 : 1);
  const [shown, setShown] = useState(() => (anim ? rolls.map(() => 1) : rolls));
  const [rolling, setRolling] = useState(anim);
  useEffect(() => {
    if (!anim) return;
    sound("roll");
    // Flicker through random faces, then settle on the real roll.
    const flick = setInterval(() => setShown(rolls.map(() => 1 + Math.floor(Math.random() * sides))), 70);
    const stop = setTimeout(() => {
      clearInterval(flick);
      setShown(rolls);
      setRolling(false);
      onLanded();
    }, 950);
    return () => {
      clearInterval(flick);
      clearTimeout(stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {shown.map((v, i) => (
        <motion.div
          key={i}
          animate={rolling ? { rotate: [0, -25, 20, -15, 10, 0], y: [0, -30, 0, -14, 0] } : { rotate: 0, y: 0, scale: [1.15, 1] }}
          transition={rolling ? { duration: 0.95, delay: i * 0.05 } : { type: "spring", stiffness: 400, damping: 12 }}
        >
          <Die value={v} sides={sides} size={size} />
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- picker ---------- */

function Picker({ result, big, animate: anim, onLanded }: { result: Extract<ToolResult, { tool: "picker" }>; big: boolean; animate: boolean; onLanded: () => void }) {
  const t = useTranslations("tools");
  const pool = result.mode === "pick" ? result.pool : result.teams.flat();
  const [spinning, setSpinning] = useState(anim);
  const [face, setFace] = useState(pool[0] ?? "");
  useEffect(() => {
    if (!anim) return;
    // Slot-machine shuffle that slows down before the reveal.
    let i = 0;
    let delay = 50;
    let timer: ReturnType<typeof setTimeout>;
    const names = pool;
    const step = () => {
      setFace(names[i++ % names.length]);
      sound("tick");
      delay *= 1.12;
      if (delay < 260) timer = setTimeout(step, delay);
      else {
        setSpinning(false);
        onLanded();
      }
    };
    step();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (spinning)
    return (
      <div className={`card flex items-center justify-center bg-butter px-8 font-display font-bold ${big ? "h-48 min-w-[40vw] text-7xl" : "h-28 min-w-64 text-4xl"}`}>
        <motion.span key={face} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.06 }}>
          {face}
        </motion.span>
      </div>
    );

  if (result.mode === "pick")
    return (
      <div className="flex flex-wrap justify-center gap-3">
        {result.picked.map((n, i) => (
          <motion.span
            key={n + i}
            initial={anim ? { scale: 0.3, rotate: -10 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 12, delay: i * 0.12 }}
            className={`card bg-butter px-6 font-display font-bold ${big ? "py-6 text-7xl" : "py-4 text-4xl"}`}
          >
            {n}
          </motion.span>
        ))}
      </div>
    );

  return (
    <div className={`grid w-full gap-3 ${result.teams.length > 2 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2"}`}>
      {result.teams.map((team, i) => (
        <motion.div
          key={i}
          initial={anim ? { y: 30, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18, delay: i * 0.15 }}
          className="tile p-3 text-left"
          style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }}
        >
          <p className={`font-display font-bold text-[#231b16] ${big ? "text-3xl" : "text-lg"}`}>{t("team", { n: i + 1 })}</p>
          <ul className={`mt-1 font-semibold text-[#231b16] ${big ? "text-2xl" : ""}`}>
            {team.map((n) => (
              <li key={n} className="truncate">
                {n}
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- wheel ---------- */

function Wheel({ slices, index, big, animate: anim, onLanded }: { slices: string[]; index: number; big: boolean; animate: boolean; onLanded: () => void }) {
  const size = big ? 520 : 280;
  const n = slices.length;
  const seg = 360 / n;
  // Land the chosen slice's middle under the pointer at the top.
  const target = 360 - (index * seg + seg / 2);
  const rot = useMotionValue(anim ? 0 : target);
  const lastSlice = useRef(-1);
  const glow = useTransform(rot, (r) => r);
  const [won, setWon] = useState(!anim);

  useEffect(() => {
    if (!anim) return;
    const controls = animate(rot, 360 * 6 + target, {
      duration: 4.2,
      ease: [0.12, 0.7, 0.16, 1],
      onUpdate: (r) => {
        // Tick each time a slice edge passes the pointer.
        const s = Math.floor((((360 - (r % 360)) % 360) / seg));
        if (s !== lastSlice.current) {
          lastSlice.current = s;
          sound("tick");
        }
      },
      onComplete: () => {
        setWon(true);
        onLanded();
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const r = 50;
  const arc = (i: number) => {
    const a0 = ((i * seg - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
    const large = seg > 180 ? 1 : 0;
    return `M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z`;
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* pointer */}
      <svg viewBox="0 0 40 40" className="absolute -top-3 left-1/2 z-10 -translate-x-1/2" style={{ width: size * 0.13 }} aria-hidden>
        <path d="M6 4 H34 L20 36 Z" fill="#f0475b" stroke="#231b16" strokeWidth={4} strokeLinejoin="round" />
      </svg>
      <motion.svg viewBox="-4 -4 108 108" className="size-full drop-shadow-[4px_5px_0_var(--color-edge)]" style={{ rotate: glow }} aria-hidden>
        <circle cx={50} cy={50} r={52} fill="#231b16" />
        {slices.map((s, i) => {
          const mid = ((i + 0.5) * seg - 90) * (Math.PI / 180);
          const tx = 50 + 31 * Math.cos(mid);
          const ty = 50 + 31 * Math.sin(mid);
          const label = [...s].length > 12 ? `${[...s].slice(0, 11).join("")}…` : s;
          return (
            <g key={i}>
              <path d={arc(i)} fill={SLICE_COLORS[i % SLICE_COLORS.length]} stroke="#231b16" strokeWidth={0.8} opacity={won && i !== index ? 0.55 : 1} />
              <text
                x={tx}
                y={ty}
                fill="#231b16"
                fontSize={n > 12 ? 4 : n > 8 ? 5 : 6.5}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${(i + 0.5) * seg} ${tx} ${ty})`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {label}
              </text>
            </g>
          );
        })}
        <circle cx={50} cy={50} r={7} fill="#fff7ec" stroke="#231b16" strokeWidth={2} />
      </motion.svg>
    </div>
  );
}
