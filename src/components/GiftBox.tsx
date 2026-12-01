"use client";

import { motion } from "framer-motion";
import { useId } from "react";

/** Wrapped present. With `open`, the lid pops off and light bursts out. */
export function GiftBox({ size = 120, open = false }: { size?: number; open?: boolean }) {
  const gid = `gb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden overflow="visible">
      <defs>
        <linearGradient id={gid} x1="0" x2="1">
          <stop offset="0" stopColor="#ffb25e" />
          <stop offset="1" stopColor="#ff8a1c" />
        </linearGradient>
      </defs>

      {open && (
        <motion.g
          initial={{ scale: 0, opacity: 0, rotate: 0 }}
          animate={{ scale: 1.6, opacity: [0, 1, 0.85], rotate: 40 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          style={{ transformOrigin: "60px 52px" }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M60 52 L56 -6 L64 -6 Z" fill={i % 2 ? "#ffd43b" : "#fff3b0"} transform={`rotate(${i * 30} 60 52)`} />
          ))}
        </motion.g>
      )}

      <rect x="18" y="50" width="84" height="58" rx="8" fill={`url(#${gid})`} stroke="#231b16" strokeWidth="4" />
      <rect x="51" y="50" width="18" height="58" fill="#4169f0" stroke="#231b16" strokeWidth="4" />
      <path d="M26 62 v30" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      <circle cx="86" cy="72" r="3" fill="#fff" opacity=".7" />
      <circle cx="34" cy="98" r="2.5" fill="#fff" opacity=".7" />

      <motion.g
        animate={open ? { y: -70, x: 26, rotate: 32, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
        transition={open ? { duration: 0.7, ease: [0.2, 0.8, 0.4, 1], opacity: { delay: 0.35, duration: 0.35 } } : { duration: 0 }}
        style={{ transformOrigin: "60px 42px" }}
      >
        <path d="M60 30 C44 6 26 16 38 28 C44 33 52 32 60 30 C68 32 76 33 82 28 C94 16 76 6 60 30Z" fill="#4169f0" stroke="#231b16" strokeWidth="4" strokeLinejoin="round" />
        <rect x="12" y="30" width="96" height="24" rx="7" fill="#ffb25e" stroke="#231b16" strokeWidth="4" />
        <rect x="51" y="30" width="18" height="24" fill="#4169f0" stroke="#231b16" strokeWidth="4" />
      </motion.g>
    </svg>
  );
}
