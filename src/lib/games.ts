/** Game catalog. Names and blurbs live in messages/en.json under games.<id>. */
export const GAMES = [
  { id: "santa", tile: "bg-pink", avatar: "santa", live: true },
  { id: "coin", tile: "bg-butter", avatar: "hamster", live: false },
  { id: "dice", tile: "bg-sky", avatar: "penguin", live: false },
  { id: "picker", tile: "bg-mint", avatar: "frog", live: false },
  { id: "wheel", tile: "bg-lilac", avatar: "cat", live: false },
  { id: "score", tile: "bg-peach", avatar: "bear", live: false },
  { id: "tod", tile: "bg-pink", avatar: "fox", live: false },
  { id: "mafia", tile: "bg-sky", avatar: "raccoon", live: false },
] as const;

export type GameId = (typeof GAMES)[number]["id"];
