"use client";

import { useEffect, useRef } from "react";

/**
 * Tiny synthesised sound kit (Web Audio, no files). Browsers only allow audio
 * after a tap, so the context unlocks on the first pointer/key press anywhere.
 * Muting is remembered per device.
 */

export const SOUND_KEY = "partyroom:muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Set once the visitor has tapped, so the context is allowed to run. */
let unlocked = false;
const listeners = new Set<() => void>();

export function isMuted() {
  try {
    return localStorage.getItem(SOUND_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(v: boolean) {
  try {
    if (v) localStorage.setItem(SOUND_KEY, "1");
    else localStorage.removeItem(SOUND_KEY);
  } catch {}
  listeners.forEach((l) => l());
  if (!v) play("tap");
}

export function subscribeMuted(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

if (typeof window !== "undefined") {
  const unlock = () => {
    unlocked = true;
    audio();
  };
  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true });
}

/* ---------- building blocks ---------- */

function tone(freq: number, at: number, dur: number, { type = "sine" as OscillatorType, vol = 0.3, slide = 0 } = {}) {
  const a = ctx!, t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(at: number, dur: number, { vol = 0.2, from = 800, to = 3000, q = 1 } = {}) {
  const a = ctx!, t = a.currentTime + at;
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf;
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(t);
}

/* ---------- the kit ---------- */

const SOUNDS = {
  /** Small UI tap. */
  tap: () => tone(660, 0, 0.08, { type: "triangle", vol: 0.15, slide: 1.4 }),
  /** Avatar picked: a springy boing. */
  pick: () => {
    tone(330, 0, 0.22, { type: "triangle", vol: 0.22, slide: 2.2 });
    tone(990, 0.12, 0.14, { vol: 0.08, slide: 1.3 });
  },
  /** Wheel or picker ticking past an option. */
  tick: () => tone(1800, 0, 0.03, { type: "square", vol: 0.05 }),
  /** Coin leaves the thumb. */
  flip: () => {
    tone(700, 0, 0.25, { type: "triangle", vol: 0.12, slide: 2.4 });
    noise(0, 0.2, { vol: 0.06, from: 3000, to: 6000, q: 2 });
  },
  /** Dice clattering on the table. */
  roll: () => {
    for (let i = 0; i < 6; i++) noise(i * 0.07 + Math.random() * 0.03, 0.05, { vol: 0.18, from: 1500, to: 900, q: 4 });
  },
  /** A result lands. */
  ding: () => {
    tone(1047, 0, 0.5, { type: "triangle", vol: 0.2 });
    tone(1568, 0.08, 0.6, { vol: 0.1 });
  },
  /** A reaction floats up. */
  pop: () => tone(520 + Math.random() * 260, 0, 0.09, { type: "sine", vol: 0.14, slide: 1.8 }),
  /** Someone joined the room. */
  join: () => {
    tone(523, 0, 0.12, { type: "triangle", vol: 0.22 });
    tone(784, 0.08, 0.18, { type: "triangle", vol: 0.22 });
  },
  /** A name drops into the hat. */
  whoosh: () => {
    noise(0, 0.28, { vol: 0.12, from: 2400, to: 500, q: 0.8 });
    tone(900, 0.02, 0.22, { vol: 0.06, slide: 0.4 });
  },
  /** The hat rattling while it shuffles. */
  shake: () => {
    for (let i = 0; i < 8; i++) noise(i * 0.13, 0.09, { vol: 0.14, from: 3000, to: 1800, q: 3 });
  },
  /** Names are drawn. */
  tada: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, { type: "triangle", vol: 0.22 }));
    tone(1568, 0.36, 0.7, { vol: 0.08 });
  },
  /** Gift wobbling before it opens. */
  wiggle: () => tone(300, 0, 0.12, { type: "square", vol: 0.05, slide: 1.6 }),
  /** Paper tear + sparkle when the gift opens. */
  unwrap: () => {
    noise(0, 0.35, { vol: 0.25, from: 600, to: 5000, q: 0.7 });
    tone(220, 0, 0.18, { type: "triangle", vol: 0.2, slide: 2.5 });
    [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.18 + i * 0.07, 0.4, { vol: 0.1 }));
  },
  /** Your match is revealed. */
  reveal: () => {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.6, { type: "triangle", vol: 0.18 }));
  },
} as const;

export type SoundName = keyof typeof SOUNDS;

export function play(name: SoundName) {
  if (isMuted()) return;
  const a = audio();
  // Before the first tap the context is suspended; skip rather than queue a pile-up.
  if (!a || !master || (a.state !== "running" && !unlocked)) return;
  try {
    SOUNDS[name]();
  } catch {}
}

/** Chime when the head count goes up (not on first load). */
export function useJoinSound(count: number | undefined) {
  const prev = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (count === undefined) return;
    if (prev.current !== undefined && count > prev.current) play("join");
    prev.current = count;
  }, [count]);
}
