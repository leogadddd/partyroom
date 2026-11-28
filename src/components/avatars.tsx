"use client";

import { useId, type ReactNode } from "react";
import { AVATAR_IDS } from "@/lib/avatar-ids";

/**
 * Hand-built avatar pack: 24 chibi characters drawn as layered SVG with
 * radial-gradient shading for a soft 3D look. Every character is a function of
 * a `Paint` helper so gradients get unique ids per rendered instance.
 */

type Paint = { fill: (hex: string) => string };
type Character = { name: string; tile: string; draw: (p: Paint) => ReactNode };

const INK = "#2b2220";
const BLUSH = "#ff8fa3";
const PINK_IN = "#f6a9bb";

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/* ---------- shared face parts ---------- */

const Eyes = ({ y = 52, dx = 10, s = 1, light = false }: { y?: number; dx?: number; s?: number; light?: boolean }) => (
  <g>
    {[50 - dx, 50 + dx].map((x) => (
      <g key={x} className="pr-eye">
        {light && <ellipse cx={x} cy={y} rx={4.6 * s} ry={5.4 * s} fill="#fff" />}
        <ellipse cx={x} cy={y} rx={3.6 * s} ry={4.4 * s} fill={INK} />
        <circle cx={x - 1.2 * s} cy={y - 1.6 * s} r={1.4 * s} fill="#fff" />
      </g>
    ))}
  </g>
);

const Blush = ({ y = 60, dx = 17 }: { y?: number; dx?: number }) => (
  <g opacity={0.55}>
    <ellipse cx={50 - dx} cy={y} rx={5} ry={3} fill={BLUSH} />
    <ellipse cx={50 + dx} cy={y} rx={5} ry={3} fill={BLUSH} />
  </g>
);

const Smile = ({ y = 64, w = 6, color = INK }: { y?: number; w?: number; color?: string }) => (
  <path d={`M${50 - w / 2} ${y} q${w / 2} ${w * 0.7} ${w} 0`} stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" />
);

const CatMouth = ({ y = 63 }: { y?: number }) => <path d={`M45 ${y} q2.5 3.2 5 0 q2.5 3.2 5 0`} stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />;

const Whiskers = ({ y = 61 }: { y?: number }) => (
  <g stroke={INK} strokeWidth={1.3} strokeLinecap="round" opacity={0.55}>
    <path d={`M30 ${y - 2} l-9 -2 M30 ${y + 2} l-9 2 M70 ${y - 2} l9 -2 M70 ${y + 2} l9 2`} />
  </g>
);

const Head = ({ p, c, r = 29, cy = 52, rx, ry }: { p: Paint; c: string; r?: number; cy?: number; rx?: number; ry?: number }) => (
  <ellipse cx={50} cy={cy} rx={rx ?? r} ry={ry ?? r} fill={p.fill(c)} />
);

const Body = ({ p, c }: { p: Paint; c: string }) => <ellipse cx={50} cy={104} rx={30} ry={24} fill={p.fill(c)} />;

const RoundEars = ({ p, c, inner, r = 10, x = 25, y = 30 }: { p: Paint; c: string; inner?: string; r?: number; x?: number; y?: number }) => (
  <g>
    {[x, 100 - x].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy={y} r={r} fill={p.fill(c)} />
        {inner && <circle cx={cx} cy={y} r={r * 0.55} fill={inner} />}
      </g>
    ))}
  </g>
);

const PointyEars = ({ p, c, inner }: { p: Paint; c: string; inner?: string }) => (
  <g>
    <path d="M23 42 L27 13 L46 29 Z" fill={p.fill(c)} strokeLinejoin="round" stroke={c} strokeWidth={4} />
    <path d="M77 42 L73 13 L54 29 Z" fill={p.fill(c)} strokeLinejoin="round" stroke={c} strokeWidth={4} />
    {inner && (
      <>
        <path d="M28 33 L30 20 L39 28 Z" fill={inner} />
        <path d="M72 33 L70 20 L61 28 Z" fill={inner} />
      </>
    )}
  </g>
);

/* ---------- the 24 characters ---------- */

export const AVATARS: Record<string, Character> = {
  bear: {
    name: "Bear",
    tile: "#ffd5b5",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#b07a50" })}
        {RoundEars({ p: p, c: "#b07a50", inner: "#e8b98f" })}
        {Head({ p: p, c: "#b07a50" })}
        <ellipse cx={50} cy={64} rx={13} ry={9.5} fill="#f2d4b0" />
        <ellipse cx={50} cy={59.5} rx={4.6} ry={3.2} fill={INK} />
        <Eyes y={50} />
        <Smile y={64.5} w={5} />
        <Blush />
      </>
    ),
  },
  cat: {
    name: "Cat",
    tile: "#dccbfb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#9ea3b0" })}
        {PointyEars({ p: p, c: "#9ea3b0", inner: PINK_IN })}
        {Head({ p: p, c: "#9ea3b0" })}
        <ellipse cx={50} cy={64} rx={11} ry={8} fill="#f3f1f6" />
        <path d="M47 59 h6 l-3 3.2 z" fill="#f17a95" strokeLinejoin="round" stroke="#f17a95" strokeWidth={1.4} />
        <CatMouth y={63} />
        <Eyes y={50} />
        <Whiskers />
        <Blush />
      </>
    ),
  },
  bunny: {
    name: "Bunny",
    tile: "#c3e3fb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f4e6d6" })}
        <g>
          <ellipse cx={38} cy={20} rx={7.5} ry={20} fill={p.fill("#f4e6d6")} transform="rotate(-10 38 20)" />
          <ellipse cx={62} cy={20} rx={7.5} ry={20} fill={p.fill("#f4e6d6")} transform="rotate(10 62 20)" />
          <ellipse cx={38} cy={21} rx={3.6} ry={14} fill={PINK_IN} transform="rotate(-10 38 21)" />
          <ellipse cx={62} cy={21} rx={3.6} ry={14} fill={PINK_IN} transform="rotate(10 62 21)" />
        </g>
        {Head({ p: p, c: "#f4e6d6" })}
        <ellipse cx={50} cy={59.5} rx={3.4} ry={2.4} fill="#f17a95" />
        <CatMouth y={62} />
        <rect x={47.6} y={64.5} width={4.8} height={4} rx={1} fill="#fff" stroke={INK} strokeWidth={1} />
        <Eyes y={50} />
        <Blush />
      </>
    ),
  },
  puppy: {
    name: "Puppy",
    tile: "#ffe9a6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#ecc898" })}
        {Head({ p: p, c: "#ecc898" })}
        <ellipse cx={24} cy={48} rx={9} ry={17} fill={p.fill("#b9824f")} transform="rotate(18 24 48)" />
        <ellipse cx={76} cy={48} rx={9} ry={17} fill={p.fill("#b9824f")} transform="rotate(-18 76 48)" />
        <ellipse cx={58} cy={46} rx={8} ry={7} fill="#d9a873" opacity={0.6} />
        <ellipse cx={50} cy={64} rx={12} ry={9} fill="#fff6ea" />
        <ellipse cx={50} cy={59} rx={5} ry={3.4} fill={INK} />
        <path d="M47.5 66 q2.5 6 5 0 z" fill="#f17a95" />
        <Smile y={64} w={6} />
        <Eyes y={50} />
        <Blush />
      </>
    ),
  },
  fox: {
    name: "Fox",
    tile: "#c9efd8",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f08a3c" })}
        {PointyEars({ p: p, c: "#f08a3c", inner: "#3b2a22" })}
        {Head({ p: p, c: "#f08a3c" })}
        <path d="M22 56 q14 -6 28 6 q14 -12 28 -6 q-6 22 -28 24 q-22 -2 -28 -24z" fill="#fff6ea" />
        <ellipse cx={50} cy={61} rx={4.4} ry={3} fill={INK} />
        <CatMouth y={64} />
        <Eyes y={50} />
        <Blush y={62} dx={18} />
      </>
    ),
  },
  panda: {
    name: "Panda",
    tile: "#fbc9d6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#3a3535" })}
        {RoundEars({ p: p, c: "#3a3535" })}
        {Head({ p: p, c: "#f7f6f2" })}
        <ellipse cx={39} cy={52} rx={7.5} ry={9.5} fill="#3a3535" transform="rotate(25 39 52)" />
        <ellipse cx={61} cy={52} rx={7.5} ry={9.5} fill="#3a3535" transform="rotate(-25 61 52)" />
        <Eyes y={51} dx={10} s={0.8} light />
        <ellipse cx={50} cy={61} rx={4.4} ry={3} fill={INK} />
        <Smile y={65} w={5} />
        <Blush y={63} dx={19} />
      </>
    ),
  },
  penguin: {
    name: "Penguin",
    tile: "#c3e3fb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#3a4a6b" })}
        <ellipse cx={50} cy={106} rx={18} ry={18} fill="#fff" />
        {Head({ p: p, c: "#3a4a6b" })}
        <circle cx={41} cy={55} r={12} fill="#fff" />
        <circle cx={59} cy={55} r={12} fill="#fff" />
        <ellipse cx={50} cy={64} rx={15} ry={11} fill="#fff" />
        <Eyes y={53} dx={9} />
        <path d="M44.5 60 q5.5 -3 11 0 q-5.5 6 -11 0z" fill="#ffa53a" />
        <Blush y={63} dx={16} />
      </>
    ),
  },
  frog: {
    name: "Frog",
    tile: "#ffe9a6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#7dcb6b" })}
        <circle cx={34} cy={36} r={11} fill={p.fill("#7dcb6b")} />
        <circle cx={66} cy={36} r={11} fill={p.fill("#7dcb6b")} />
        {Head({ p: p, c: "#7dcb6b", cy: 57, rx: 32, ry: 25 })}
        <circle cx={34} cy={36} r={7} fill="#fff" />
        <circle cx={66} cy={36} r={7} fill="#fff" />
        <circle cx={35} cy={37} r={4.4} fill={INK} />
        <circle cx={67} cy={37} r={4.4} fill={INK} />
        <circle cx={33.8} cy={35.4} r={1.5} fill="#fff" />
        <circle cx={65.8} cy={35.4} r={1.5} fill="#fff" />
        <path d="M36 60 q14 12 28 0" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <Blush y={60} dx={22} />
      </>
    ),
  },
  owl: {
    name: "Owl",
    tile: "#dccbfb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#a9805c" })}
        <path d="M24 36 L22 18 L38 28 Z M76 36 L78 18 L62 28 Z" fill={p.fill("#8a6444")} />
        {Head({ p: p, c: "#a9805c" })}
        <circle cx={39} cy={51} r={10.5} fill="#f6e7d2" />
        <circle cx={61} cy={51} r={10.5} fill="#f6e7d2" />
        <Eyes y={51} dx={11} s={1.15} />
        <path d="M46.5 58 L53.5 58 L50 65 Z" fill="#ffa53a" strokeLinejoin="round" stroke="#ffa53a" strokeWidth={1.5} />
        <path d="M38 88 q4 4 8 0 M54 88 q4 4 8 0 M46 94 q4 4 8 0" stroke="#e7cfae" strokeWidth={2} fill="none" strokeLinecap="round" />
      </>
    ),
  },
  mouse: {
    name: "Mouse",
    tile: "#fbc9d6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#b9b6c4" })}
        {RoundEars({ p: p, c: "#b9b6c4", inner: PINK_IN, r: 14, x: 22, y: 32 })}
        {Head({ p: p, c: "#b9b6c4", r: 27, cy: 55 })}
        <ellipse cx={50} cy={62} rx={3.4} ry={2.6} fill="#f17a95" />
        <CatMouth y={64.5} />
        <Eyes y={53} dx={9} />
        <Whiskers y={63} />
        <Blush y={62} dx={16} />
      </>
    ),
  },
  pig: {
    name: "Piglet",
    tile: "#c9efd8",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f7a9b8" })}
        <path d="M24 36 L26 20 L40 28 Z M76 36 L74 20 L60 28 Z" fill={p.fill("#f08da2")} strokeLinejoin="round" stroke="#f08da2" strokeWidth={4} />
        {Head({ p: p, c: "#f7a9b8" })}
        <ellipse cx={50} cy={62} rx={10} ry={7} fill={p.fill("#f48ca2")} />
        <ellipse cx={46.5} cy={62} rx={1.8} ry={2.6} fill="#b64b63" />
        <ellipse cx={53.5} cy={62} rx={1.8} ry={2.6} fill="#b64b63" />
        <Eyes y={49} dx={11} />
        <Blush y={58} dx={20} />
      </>
    ),
  },
  koala: {
    name: "Koala",
    tile: "#ffd5b5",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#a7adb6" })}
        {RoundEars({ p: p, c: "#a7adb6", inner: "#f0e6ea", r: 15, x: 21, y: 40 })}
        {Head({ p: p, c: "#a7adb6", r: 27, cy: 55 })}
        <ellipse cx={50} cy={61} rx={7} ry={9} fill={p.fill("#3a3536")} />
        <Eyes y={52} dx={12} />
        <Smile y={71} w={5} />
        <Blush y={63} dx={18} />
      </>
    ),
  },
  reindeer: {
    name: "Reindeer",
    tile: "#c9efd8",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#b47b4e" })}
        <g stroke="#7a4e2d" strokeWidth={4.5} strokeLinecap="round" fill="none">
          <path d="M34 30 C30 18 24 14 18 8 M27 18 L18 20 M30 13 L33 4" />
          <path d="M66 30 C70 18 76 14 82 8 M73 18 L82 20 M70 13 L67 4" />
        </g>
        <ellipse cx={24} cy={40} rx={9} ry={5} fill={p.fill("#b47b4e")} transform="rotate(25 24 40)" />
        <ellipse cx={76} cy={40} rx={9} ry={5} fill={p.fill("#b47b4e")} transform="rotate(-25 76 40)" />
        {Head({ p: p, c: "#b47b4e" })}
        <ellipse cx={50} cy={65} rx={13} ry={9.5} fill="#f2d4b0" />
        <circle cx={50} cy={60} r={6} fill={p.fill("#f0475b")} />
        <Smile y={67} w={5} />
        <Eyes y={49} />
        <Blush y={58} />
      </>
    ),
  },
  snowman: {
    name: "Snowman",
    tile: "#c3e3fb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f7fbff" })}
        {Head({ p: p, c: "#f7fbff", cy: 54, r: 27 })}
        <rect x={31} y={74} width={38} height={9} rx={4.5} fill={p.fill("#f0475b")} />
        <rect x={56} y={78} width={9} height={18} rx={4} fill={p.fill("#f0475b")} />
        <path d="M37 74v9 M45 74v9" stroke="#fff" strokeWidth={2} opacity={0.6} />
        <rect x={30} y={27} width={40} height={6} rx={3} fill="#2f2b2b" />
        <rect x={36} y={8} width={28} height={22} rx={4} fill={p.fill("#3b3636")} />
        <rect x={36} y={22} width={28} height={5} fill="#f0475b" />
        <Eyes y={50} dx={9} s={0.9} />
        <path d="M49 58 L66 61 L49 63 Z" fill="#ff8a2b" strokeLinejoin="round" stroke="#ff8a2b" strokeWidth={1.5} />
        {[40, 45, 51, 57, 62].map((x, i) => (
          <circle key={x} cx={x} cy={67 + (i === 0 || i === 4 ? -1.5 : i === 2 ? 1.5 : 0.8)} r={1.5} fill={INK} />
        ))}
        <Blush y={60} dx={18} />
      </>
    ),
  },
  elf: {
    name: "Elf",
    tile: "#fbc9d6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#3faf6e" })}
        <path d="M24 50 L8 38 L26 60 Z M76 50 L92 38 L74 60 Z" fill={p.fill("#ffd2ad")} strokeLinejoin="round" stroke="#ffd2ad" strokeWidth={3} />
        {Head({ p: p, c: "#ffd9b8", cy: 55, r: 27 })}
        <path d="M22 40 Q40 -4 80 12 Q70 22 78 40 Z" fill={p.fill("#3faf6e")} />
        <circle cx={82} cy={13} r={5.5} fill={p.fill("#ffd43b")} />
        <rect x={20} y={34} width={60} height={9} rx={4.5} fill={p.fill("#f0475b")} />
        <Eyes y={55} dx={10} />
        <Smile y={66} w={7} />
        <Blush y={63} dx={17} />
      </>
    ),
  },
  santa: {
    name: "Santa",
    tile: "#c9efd8",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#e5484d" })}
        {Head({ p: p, c: "#ffd9b8", cy: 52, r: 26 })}
        <path d="M27 74 Q22 60 30 58 Q50 70 70 58 Q78 60 73 74 Q66 92 50 92 Q34 92 27 74Z" fill={p.fill("#ffffff")} />
        <path d="M38 64 q6 -5 12 -1 q6 -4 12 1 q-6 4 -12 1 q-6 3 -12 -1z" fill="#f3f3f3" stroke="#e2e2e2" strokeWidth={1} />
        <ellipse cx={50} cy={58} rx={3.6} ry={3} fill="#f6a58f" />
        <path d="M24 36 Q34 4 66 10 Q86 16 86 40 L76 38 Q72 24 62 22 Z" fill={p.fill("#e5484d")} />
        <circle cx={84} cy={42} r={6.5} fill={p.fill("#ffffff")} />
        <rect x={20} y={31} width={60} height={11} rx={5.5} fill={p.fill("#ffffff")} />
        <Eyes y={50} dx={9} s={0.85} />
        <Blush y={55} dx={16} />
      </>
    ),
  },
  gingerbread: {
    name: "Gingerbread",
    tile: "#dccbfb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#c98b55" })}
        <circle cx={50} cy={92} r={3} fill="#f0475b" />
        {Head({ p: p, c: "#c98b55" })}
        <path d="M27 38 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <Eyes y={52} />
        <path d="M41 62 q9 9 18 0" stroke="#fff" strokeWidth={2.8} fill="none" strokeLinecap="round" />
        <circle cx={32} cy={60} r={4.5} fill="#f6a2b0" opacity={0.75} />
        <circle cx={68} cy={60} r={4.5} fill="#f6a2b0" opacity={0.75} />
      </>
    ),
  },
  chick: {
    name: "Chick",
    tile: "#c3e3fb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#ffd95a" })}
        <path d="M46 26 q-2 -10 4 -12 M50 25 q2 -12 8 -10 M54 26 q6 -6 9 -2" stroke="#f5c02c" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        {Head({ p: p, c: "#ffd95a" })}
        <Eyes y={51} dx={11} />
        <path d="M44 59 L56 59 L50 66 Z" fill="#ff9a3a" strokeLinejoin="round" stroke="#ff9a3a" strokeWidth={2} />
        <path d="M44 59 L56 59" stroke="#d9741a" strokeWidth={1.2} />
        <Blush y={60} dx={19} />
      </>
    ),
  },
  raccoon: {
    name: "Raccoon",
    tile: "#ffe9a6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#9a98a0" })}
        {PointyEars({ p: p, c: "#9a98a0", inner: "#4b4650" })}
        {Head({ p: p, c: "#9a98a0" })}
        <path d="M20 50 q15 -12 30 -2 q15 -10 30 2 q-4 12 -14 10 q-8 -2 -16 -4 q-8 2 -16 4 q-10 2 -14 -10z" fill="#4b4650" />
        <Eyes y={52} dx={11} s={0.85} light />
        <ellipse cx={50} cy={66} rx={10} ry={7.5} fill="#f3f1f6" />
        <ellipse cx={50} cy={61.5} rx={4} ry={2.8} fill={INK} />
        <CatMouth y={65} />
      </>
    ),
  },
  lion: {
    name: "Lion",
    tile: "#fbc9d6",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f2b54a" })}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={i} cx={50 + Math.cos(a) * 30} cy={52 + Math.sin(a) * 30} r={11} fill={p.fill("#d9822b")} />;
        })}
        {Head({ p: p, c: "#f2b54a", r: 27 })}
        <ellipse cx={50} cy={63} rx={11} ry={8} fill="#fff1d6" />
        <path d="M46 58 h8 l-4 4 z" fill="#8b4a2b" strokeLinejoin="round" stroke="#8b4a2b" strokeWidth={1.5} />
        <CatMouth y={63} />
        <Eyes y={50} dx={9} />
        <Blush y={59} dx={16} />
      </>
    ),
  },
  tiger: {
    name: "Tiger",
    tile: "#c9efd8",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f4a23c" })}
        {RoundEars({ p: p, c: "#f4a23c", inner: "#fff1d6", r: 9, x: 26, y: 30 })}
        {Head({ p: p, c: "#f4a23c" })}
        <g stroke="#3b2a22" strokeWidth={3} strokeLinecap="round" fill="none">
          <path d="M50 25 v8 M43 27 l2 6 M57 27 l-2 6" />
          <path d="M22 50 h7 M23 57 h6 M78 50 h-7 M77 57 h-6" />
        </g>
        <ellipse cx={50} cy={64} rx={12} ry={8.5} fill="#fff6ea" />
        <ellipse cx={50} cy={59.5} rx={4.2} ry={3} fill="#e8637a" />
        <CatMouth y={63} />
        <Eyes y={49} />
      </>
    ),
  },
  monkey: {
    name: "Monkey",
    tile: "#dccbfb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#9b6a47" })}
        {RoundEars({ p: p, c: "#9b6a47", inner: "#f3cfa9", r: 10, x: 19, y: 54 })}
        {Head({ p: p, c: "#9b6a47" })}
        <circle cx={42} cy={50} r={11} fill="#f3cfa9" />
        <circle cx={58} cy={50} r={11} fill="#f3cfa9" />
        <ellipse cx={50} cy={64} rx={16} ry={12} fill={p.fill("#f3cfa9")} />
        <Eyes y={50} dx={8} />
        <circle cx={47.5} cy={60} r={1.4} fill={INK} />
        <circle cx={52.5} cy={60} r={1.4} fill={INK} />
        <Smile y={66} w={9} />
      </>
    ),
  },
  hamster: {
    name: "Hamster",
    tile: "#c3e3fb",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#f6c08f" })}
        {RoundEars({ p: p, c: "#f6c08f", inner: PINK_IN, r: 8, x: 30, y: 30 })}
        {Head({ p: p, c: "#f6c08f", rx: 32, ry: 28, cy: 54 })}
        <ellipse cx={50} cy={66} rx={20} ry={13} fill="#fff6ea" />
        <circle cx={29} cy={62} r={9} fill="#fff6ea" />
        <circle cx={71} cy={62} r={9} fill="#fff6ea" />
        <ellipse cx={50} cy={59} rx={3} ry={2.2} fill="#f17a95" />
        <CatMouth y={61.5} />
        <rect x={47.8} y={64} width={4.4} height={3.6} rx={1} fill="#fff" stroke={INK} strokeWidth={1} />
        <Eyes y={50} dx={12} />
        <Blush y={60} dx={21} />
      </>
    ),
  },
  polarbear: {
    name: "Polar bear",
    tile: "#ffd5b5",
    draw: (p) => (
      <>
        {Body({ p: p, c: "#4169f0" })}
        {RoundEars({ p: p, c: "#eef3f8", inner: "#d6e1ec", y: 34 })}
        {Head({ p: p, c: "#eef3f8", cy: 55, r: 27 })}
        <path d="M22 44 Q24 14 50 14 Q76 14 78 44 Z" fill={p.fill("#7fb6f5")} />
        <rect x={20} y={38} width={60} height={10} rx={5} fill={p.fill("#4169f0")} />
        <circle cx={50} cy={12} r={7} fill={p.fill("#ffffff")} />
        <ellipse cx={50} cy={66} rx={12} ry={9} fill="#ffffff" />
        <ellipse cx={50} cy={61.5} rx={4.4} ry={3} fill={INK} />
        <Smile y={66} w={5} />
        <Eyes y={55} dx={10} />
        <Blush y={63} dx={17} />
      </>
    ),
  },
};

export { AVATAR_IDS };

export function Avatar({
  id,
  size = 64,
  tile = true,
  className = "",
  ring = false,
  alive = true,
  bob = false,
}: {
  id: string;
  size?: number;
  tile?: boolean;
  className?: string;
  ring?: boolean;
  /** Blink now and then. */
  alive?: boolean;
  /** Gently bounce in place. */
  bob?: boolean;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  // Stable per-instance timing so a crowd of avatars doesn't blink in unison.
  const seed = [...(rawId + id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ch = AVATARS[id] ?? AVATARS.bear;
  const used = new Map<string, string>();
  const paint: Paint = {
    fill: (hex) => {
      const gid = `g${uid}${hex.slice(1)}`;
      used.set(hex, gid);
      return `url(#${gid})`;
    },
  };
  const art = ch.draw(paint);
  const radius = Math.max(10, size * 0.26);

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden ${tile ? "border-ink" : ""} ${alive ? "pr-alive" : ""} ${className}`}
      style={{
        ["--blink" as string]: `${4 + (seed % 5)}s`,
        ["--blink-delay" as string]: `-${(seed % 37) / 10}s`,
        ["--bob-delay" as string]: `-${(seed % 23) / 10}s`,
        width: size,
        height: size,
        borderRadius: radius,
        background: tile ? ch.tile : "transparent",
        borderWidth: tile ? (size >= 64 ? 3 : 2) : 0,
        boxShadow: ring ? "0 0 0 3px #fff, 0 0 0 6px #231b16" : undefined,
      }}
      role="img"
      aria-label={ch.name}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden className={bob ? "pr-bob" : undefined}>
        <defs>
          {[...used].map(([hex, gid]) => (
            <radialGradient key={gid} id={gid} cx="36%" cy="30%" r="78%">
              <stop offset="0" stopColor={shade(hex, 0.45)} />
              <stop offset="0.55" stopColor={hex} />
              <stop offset="1" stopColor={shade(hex, -0.2)} />
            </radialGradient>
          ))}
        </defs>
        {tile && <ellipse cx={50} cy={96} rx={34} ry={6} fill="#000" opacity={0.06} />}
        {art}
      </svg>
    </span>
  );
}
