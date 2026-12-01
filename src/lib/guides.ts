import type { GameId } from "@/lib/games";

/**
 * Tutorial steps per game. Live games have a real screenshot per step in
 * public/games/<id>/<n>.webp (captured from the app); coming-soon games list
 * their planned steps without pictures. Captions live in messages under guide.<id>.steps.
 */
export const GUIDES: Record<GameId, { steps: number; shots: boolean }> = {
  santa: { steps: 6, shots: true },
  coin: { steps: 4, shots: true },
  dice: { steps: 4, shots: true },
  picker: { steps: 4, shots: true },
  wheel: { steps: 4, shots: true },
  score: { steps: 3, shots: false },
  tod: { steps: 3, shots: false },
  mafia: { steps: 3, shots: false },
};

export const shotSrc = (game: GameId, n: number) => `/games/${game}/${n}.webp`;
