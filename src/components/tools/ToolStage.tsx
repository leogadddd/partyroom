"use client";

import { animate, motion, useAnimationControls, useMotionValue } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatars";
import { Confetti } from "@/components/ui";
import { play as sound } from "@/lib/client/sound";
import type { ToolId, ToolPlay, ToolResult } from "@/lib/tools";

const SLICE_COLORS = ["#ff5d8f", "#ffd43b", "#4cc3ff", "#3ddc97", "#a98bff", "#ff962e", "#f0475b", "#2fa36b"];
const MASCOT: Record<ToolId, string> = { coin: "hamster", dice: "penguin", picker: "frog", wheel: "cat" };

/** Measure the stage so every tool sizes itself to fit one screen. */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 320, h: 320 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
}

/**
 * The big animated result for a quick tool. Fills its parent and scales to it.
 * A play animates once, when its sequence number is new to this screen;
 * whatever was showing when the page opened is drawn in its final state.
 */
export function ToolStage({ tool, play, big = false, who }: { tool: ToolId; play: ToolPlay | null; big?: boolean; who?: (by: string) => string | null }) {
  const t = useTranslations("tools");
  const [ref, box] = useBox<HTMLDivElement>();
  const [firstSeq] = useState(play?.seq ?? 0);
  const fresh = !!play && play.seq !== firstSeq;
  // Which play has finished animating. Per play, so a new one is never "landed" early.
  const [landedSeq, setLandedSeq] = useState(firstSeq);
  const landed = !fresh || landedSeq === play?.seq;

  const by = play && who ? who(play.by) : null;
  const done = () => {
    setLandedSeq(play?.seq ?? 0);
    sound("ding");
  };
  // Room for the headline under the result.
  const caption = big ? 130 : 76;
  const fit = Math.max(120, Math.min(box.w, box.h - caption));

  return (
    <div ref={ref} className="relative flex size-full min-h-0 flex-col items-center justify-center overflow-hidden text-center">
      {/* Mounted only when a result lands: it picks random pieces on mount, which a prerender can't do. */}
      {fresh && landed && <Confetti key={play?.seq} active count={big ? 90 : 50} />}
      {!play ? (
        <Idle tool={tool} size={fit} big={big} />
      ) : (
        <div key={play.seq} className="flex w-full flex-col items-center">
          <Result result={play.result} fit={fit} width={box.w} animate={fresh} onLanded={done} />
          <motion.div className="mt-3" style={{ minHeight: caption - 20 }} initial={{ opacity: 0 }} animate={{ opacity: landed ? 1 : 0 }}>
            <Headline result={play.result} big={big} />
            {by && <p className={`font-hand text-ink-soft ${big ? "text-3xl" : "text-lg"}`}>{t("by", { name: by })}</p>}
          </motion.div>
        </div>
      )}
    </div>
  );
}

/** Before the first play: the tool's mascot, waiting. */
function Idle({ tool, size, big }: { tool: ToolId; size: number; big: boolean }) {
  const t = useTranslations("tools");
  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <Avatar id={MASCOT[tool]} size={Math.min(size * 0.55, big ? 260 : 150)} tile={false} bob />
        <span className="sticker absolute -top-2 left-[78%] whitespace-nowrap bg-white" style={{ rotate: "6deg" }}>
          {t(`idle.${tool}`)}
        </span>
      </div>
      <p className={`mt-3 font-display font-semibold text-ink-soft ${big ? "text-5xl" : "text-xl"}`}>{t("nothingYet")}</p>
    </div>
  );
}

function Headline({ result, big }: { result: ToolResult; big: boolean }) {
  const t = useTranslations("tools");
  const cls = `font-display font-bold leading-tight ${big ? "text-7xl" : "text-3xl"}`;
  switch (result.tool) {
    case "coin":
      return <p className={cls}>{t(result.side)}</p>;
    case "dice":
      return <p className={cls}>{result.rolls.length > 1 ? t("total", { total: result.rolls.reduce((a, b) => a + b, 0) }) : t("rolled", { n: result.rolls[0] })}</p>;
    case "picker":
      return result.mode === "pick" ? <p className={`font-display font-semibold text-ink-soft ${big ? "text-3xl" : "text-base"}`}>{t("pickedFrom", { count: result.pool.length })}</p> : null;
    case "wheel":
      return <p className={`${cls} break-words`}>{result.slices[result.index]}</p>;
  }
}

function Result({ result, fit, width, animate: anim, onLanded }: { result: ToolResult; fit: number; width: number; animate: boolean; onLanded: () => void }) {
  switch (result.tool) {
    case "coin":
      return <Coin side={result.side} size={fit * 0.78} animate={anim} onLanded={onLanded} />;
    case "dice":
      return <Dice sides={result.sides} rolls={result.rolls} fit={fit} width={width} animate={anim} onLanded={onLanded} />;
    case "picker":
      return <Picker result={result} fit={fit} animate={anim} onLanded={onLanded} />;
    case "wheel":
      return <Wheel slices={result.slices} index={result.index} size={fit * 0.96} animate={anim} onLanded={onLanded} />;
  }
}

/* ---------- coin: two illustrated faces and an edge, flipped in 3D ---------- */

function Coin({ side, size, animate: anim, onLanded }: { side: "heads" | "tails"; size: number; animate: boolean; onLanded: () => void }) {
  const end = 1800 + (side === "tails" ? 180 : 0);
  useEffect(() => {
    if (!anim) return;
    sound("flip");
    const t1 = setTimeout(onLanded, 1650);
    return () => clearTimeout(t1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const depth = size * 0.07;
  const face = (src: string, back: boolean) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className="absolute inset-0 size-full select-none"
      style={{ backfaceVisibility: "hidden", transform: `${back ? "rotateY(180deg) " : ""}translateZ(${depth / 2}px)` }}
    />
  );
  return (
    <div style={{ perspective: size * 4 }}>
      <motion.div
        className="relative"
        style={{ width: size, height: size, transformStyle: "preserve-3d" }}
        initial={anim ? { rotateY: 0, y: 0 } : false}
        animate={{ rotateY: end, y: anim ? [0, -size * 0.4, 0] : 0, scale: anim ? [1, 1.12, 1] : 1, rotateX: anim ? [0, 18, 0] : 0 }}
        transition={{ duration: anim ? 1.6 : 0, ease: [0.2, 0.7, 0.3, 1] }}
      >
        {/* The rim: a stack of thin discs so the coin has thickness mid-flip. */}
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="absolute inset-[1%] rounded-full bg-[#b9770a]" style={{ transform: `translateZ(${-depth / 2 + (depth * i) / 5}px)` }} />
        ))}
        {face("/art/coin-heads.svg", false)}
        {face("/art/coin-tails.svg", true)}
      </motion.div>
    </div>
  );
}

/* ---------- dice: real 3D cubes ---------- */

// Where each face sits on the cube, and the rotation that brings it to the front.
const FACES = [
  { v: 1, place: "rotateY(0deg)", show: { x: 0, y: 0 } },
  { v: 6, place: "rotateY(180deg)", show: { x: 0, y: 180 } },
  { v: 2, place: "rotateY(90deg)", show: { x: 0, y: -90 } },
  { v: 5, place: "rotateY(-90deg)", show: { x: 0, y: 90 } },
  { v: 3, place: "rotateX(90deg)", show: { x: -90, y: 0 } },
  { v: 4, place: "rotateX(-90deg)", show: { x: 90, y: 0 } },
];

function Cube({ value, sides, size, animate: anim, delay }: { value: number; sides: number; size: number; animate: boolean; delay: number }) {
  const d6 = sides === 6;
  // d6 lands on its real face; other dice show the roll on the front, other numbers around it.
  const target = d6 ? FACES.find((f) => f.v === value)!.show : FACES[0].show;
  const label = (i: number) => {
    if (d6) return FACES[i].v;
    if (i === 0) return value;
    const n = ((value + i * 3 - 1) % sides) + 1;
    return n === value ? (value % sides) + 1 : n;
  };
  return (
    <div style={{ perspective: size * 5, width: size, height: size }}>
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d" }}
        initial={anim ? { rotateX: 0, rotateY: 0, y: 0 } : false}
        animate={{
          // Settle with a slight tilt so you can see it's a cube.
          rotateX: target.x + (anim ? 720 : 0) - 18,
          rotateY: target.y + (anim ? 540 : 0) + 22,
          y: anim ? [0, -size * 0.9, 0, -size * 0.25, 0] : 0,
        }}
        transition={{ duration: anim ? 1.1 : 0, delay: anim ? delay : 0, ease: [0.25, 0.8, 0.3, 1] }}
      >
        {FACES.map((f, i) =>
          d6 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`/art/die-${f.v}.svg`} alt="" draggable={false} className="absolute inset-0 size-full select-none" style={{ transform: `${f.place} translateZ(${size / 2}px)` }} />
          ) : (
            <span
              key={i}
              className="absolute inset-0 flex items-center justify-center rounded-[20%] border-[4px] border-[#231b16] font-display font-bold text-[#231b16]"
              style={{ transform: `${f.place} translateZ(${size / 2}px)`, background: "radial-gradient(circle at 35% 30%, #fff, #fff6e8 70%, #f1dfc4)", fontSize: size * 0.44 }}
            >
              {label(i)}
            </span>
          ),
        )}
      </motion.div>
    </div>
  );
}

function Dice({ sides, rolls, fit, width, animate: anim, onLanded }: { sides: number; rolls: number[]; fit: number; width: number; animate: boolean; onLanded: () => void }) {
  const perRow = rolls.length <= 3 ? rolls.length : Math.ceil(rolls.length / 2);
  const rows = Math.ceil(rolls.length / perRow);
  const size = Math.min(fit / rows / 1.5, (width - 24) / perRow / 1.45, 170);
  useEffect(() => {
    if (!anim) return;
    sound("roll");
    const t1 = setTimeout(onLanded, 1100 + rolls.length * 60);
    return () => clearTimeout(t1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${perRow}, ${size}px)`, gap: size * 0.42, paddingTop: size * 0.3, paddingBottom: size * 0.18 }}>
      {rolls.map((v, i) => (
        <Cube key={i} value={v} sides={sides} size={size} animate={anim} delay={i * 0.06} />
      ))}
    </div>
  );
}

/* ---------- picker ---------- */

function Picker({ result, fit, animate: anim, onLanded }: { result: Extract<ToolResult, { tool: "picker" }>; fit: number; animate: boolean; onLanded: () => void }) {
  const t = useTranslations("tools");
  const pool = result.mode === "pick" ? result.pool : result.teams.flat();
  const [spinning, setSpinning] = useState(anim);
  const [face, setFace] = useState(pool[0] ?? "");
  const text = fit > 400 ? "text-7xl" : "text-4xl";
  useEffect(() => {
    if (!anim) return;
    // Slot-machine shuffle that slows down before the reveal.
    let i = 0;
    let delay = 50;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      setFace(pool[i++ % pool.length]);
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
      <div className={`card flex items-center justify-center bg-butter px-8 font-display font-bold ${text}`} style={{ height: fit * 0.42, minWidth: Math.min(fit * 0.9, 520) }}>
        <motion.span key={face} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.06 }}>
          {face}
        </motion.span>
      </div>
    );

  if (result.mode === "pick")
    return (
      <div className="flex max-w-full flex-wrap justify-center gap-3">
        {result.picked.map((n, i) => (
          <motion.span
            key={n + i}
            initial={anim ? { scale: 0.3, rotate: -10 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 12, delay: i * 0.12 }}
            className={`card bg-butter px-6 py-4 font-display font-bold ${result.picked.length > 2 ? "text-2xl" : text}`}
          >
            {n}
          </motion.span>
        ))}
      </div>
    );

  return (
    <div className={`grid w-full gap-2 ${result.teams.length > 2 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2"}`} style={{ maxHeight: fit }}>
      {result.teams.map((team, i) => (
        <motion.div
          key={i}
          initial={anim ? { y: 30, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18, delay: i * 0.15 }}
          className="tile min-w-0 overflow-hidden p-3 text-left"
          style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }}
        >
          <p className="font-display text-lg font-bold text-[#231b16]">{t("team", { n: i + 1 })}</p>
          <p className="text-sm font-semibold break-words text-[#231b16]">{team.join(", ")}</p>
        </motion.div>
      ))}
    </div>
  );
}

/* ---------- wheel ---------- */

function Wheel({ slices, index, size, animate: anim, onLanded }: { slices: string[]; index: number; size: number; animate: boolean; onLanded: () => void }) {
  const n = slices.length;
  const seg = 360 / n;
  // Land the chosen slice's middle under the pointer at the top.
  const target = 360 - (index * seg + seg / 2);
  const rot = useMotionValue(anim ? 0 : target);
  const pointer = useAnimationControls();
  const lastSlice = useRef(-1);
  const [won, setWon] = useState(!anim);

  useEffect(() => {
    if (!anim) return;
    const controls = animate(rot, 360 * 6 + target, {
      duration: 4.4,
      ease: [0.12, 0.7, 0.16, 1],
      onUpdate: (r) => {
        // Tick, and flick the pointer, each time a slice edge passes it.
        const s = Math.floor(((360 - (r % 360)) % 360) / seg);
        if (s !== lastSlice.current) {
          lastSlice.current = s;
          sound("tick");
          pointer.start({ rotate: [0, -18, 0], transition: { duration: 0.12 } });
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

  const R = 46;
  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
  };
  const arc = (i: number) => {
    const [x0, y0] = pt(i * seg, R);
    const [x1, y1] = pt((i + 1) * seg, R);
    return `M50 50 L${x0} ${y0} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
  };
  const maxChars = n > 12 ? 7 : n > 8 ? 9 : 12;
  const fontSize = n > 12 ? 3.6 : n > 8 ? 4.4 : 5.6;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <motion.svg viewBox="0 0 40 46" className="absolute left-1/2 z-10 -translate-x-1/2" style={{ width: size * 0.12, top: -size * 0.03, originY: 0.25 }} animate={pointer} aria-hidden>
        <path d="M5 6 Q20 -2 35 6 L20 44 Z" fill="#f0475b" stroke="#231b16" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={20} cy={11} r={4} fill="#fff" opacity={0.7} />
      </motion.svg>
      <motion.svg viewBox="0 0 100 100" className="size-full" style={{ rotate: rot }} aria-hidden>
        <circle cx={50} cy={50} r={50} fill="#231b16" />
        <circle cx={50} cy={50} r={48.5} fill="#ff962e" />
        {slices.map((s, i) => {
          const mid = (i + 0.5) * seg;
          const [tx, ty] = pt(mid, R * 0.6);
          const label = [...s].length > maxChars ? `${[...s].slice(0, maxChars - 1).join("")}…` : s;
          // Text runs along the radius, reading outwards; flipped on the left half so it's never upside down.
          const flip = mid > 180;
          return (
            <g key={i}>
              <path d={arc(i)} fill={SLICE_COLORS[i % SLICE_COLORS.length]} stroke="#231b16" strokeWidth={0.9} opacity={won && i !== index ? 0.45 : 1} />
              <text
                x={tx}
                y={ty}
                fill="#231b16"
                fontSize={fontSize}
                fontWeight={800}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${flip ? mid + 90 : mid - 90} ${tx} ${ty})`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {label}
              </text>
            </g>
          );
        })}
        {/* Bulbs around the rim: one at each slice edge and one halfway. */}
        {Array.from({ length: n * 2 }, (_, i) => {
          const [bx, by] = pt((i * seg) / 2, 48);
          return <circle key={i} cx={bx} cy={by} r={1.3} fill={i % 2 ? "#fff7ec" : "#ffd43b"} stroke="#231b16" strokeWidth={0.4} />;
        })}
        <circle cx={50} cy={50} r={9} fill="#fff7ec" stroke="#231b16" strokeWidth={2} />
        <path d="M50 44.5 L51.6 48.4 L55.6 48.6 L52.5 51.2 L53.5 55.2 L50 53 L46.5 55.2 L47.5 51.2 L44.4 48.6 L48.4 48.4 Z" fill="#ffd43b" stroke="#231b16" strokeWidth={0.8} strokeLinejoin="round" />
      </motion.svg>
    </div>
  );
}
