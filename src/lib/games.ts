/** Game catalog. Names and blurbs live in messages/en.json under games.<id>. `solo` tools open at /play/<id> and can become a room. */
export const GAMES = [
  { id: "santa", tile: "bg-pink", avatar: "santa", live: true },
  { id: "coin", solo: true, tile: "bg-butter", avatar: "hamster", live: true },
  { id: "dice", solo: true, tile: "bg-sky", avatar: "penguin", live: true },
  { id: "picker", solo: true, tile: "bg-mint", avatar: "frog", live: true },
  { id: "wheel", solo: true, tile: "bg-lilac", avatar: "cat", live: true },
  { id: "score", tile: "bg-peach", avatar: "bear", live: false },
  { id: "tod", tile: "bg-pink", avatar: "fox", live: false },
  { id: "mafia", tile: "bg-sky", avatar: "raccoon", live: false },
] as const;

export type GameId = (typeof GAMES)[number]["id"];
