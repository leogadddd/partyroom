export function GiftBox({ size = 120 }: { size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id="gb" x1="0" x2="1">
          <stop offset="0" stopColor="#ffb25e" />
          <stop offset="1" stopColor="#ff8a1c" />
        </linearGradient>
      </defs>
      <path d="M60 30 C44 6 26 16 38 28 C44 33 52 32 60 30 C68 32 76 33 82 28 C94 16 76 6 60 30Z" fill="#4169f0" stroke="#231b16" strokeWidth="4" strokeLinejoin="round" />
      <rect x="18" y="50" width="84" height="58" rx="8" fill="url(#gb)" stroke="#231b16" strokeWidth="4" />
      <rect x="12" y="30" width="96" height="24" rx="7" fill="#ffb25e" stroke="#231b16" strokeWidth="4" />
      <rect x="51" y="30" width="18" height="78" fill="#4169f0" stroke="#231b16" strokeWidth="4" />
      <path d="M26 62 v30" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      <circle cx="86" cy="72" r="3" fill="#fff" opacity=".7" />
      <circle cx="34" cy="98" r="2.5" fill="#fff" opacity=".7" />
    </svg>
  );
}
