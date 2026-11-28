/**
 * Room codes like BELL-42: a short festive word plus two digits.
 * Words avoid O and I, digits avoid 0 and 1, so nothing can be misread (0/O, 1/I).
 */
export const CODE_WORDS = [
  "BELL", "STAR", "CAKE", "DEER", "ELF", "FUDGE", "GLEE", "HAPPY", "JUMP", "MERRY",
  "PEAR", "SNUG", "TREE", "YULE", "CHEER", "MAPLE", "BERRY", "CANDY", "SUGAR", "PLUM",
  "BEAR", "NUT", "HUSH", "FUZZ", "PUNCH", "JAZZ", "WRAP", "PARTY", "SLED", "ZEST",
  "WAFFLE", "MUFFLER", "JELLY", "HUG", "TUBA", "PLUSH", "CAMEL", "LLAMA", "PECAN", "MANGA",
];
const DIGITS = "23456789";

export function randomCode(rand: () => number = Math.random) {
  const w = CODE_WORDS[Math.floor(rand() * CODE_WORDS.length)];
  const d = DIGITS[Math.floor(rand() * DIGITS.length)] + DIGITS[Math.floor(rand() * DIGITS.length)];
  return `${w}-${d}`;
}

/** Accepts "bell42", "Bell 42", "BELL-42" → "BELL-42". Returns null if it can't be a code. */
export function normalizeCode(input: string) {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = s.match(/^([A-Z]{2,8})([0-9]{2})$/);
  return m ? `${m[1]}-${m[2]}` : null;
}
