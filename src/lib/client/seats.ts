/**
 * Remembers this browser's rooms (player and host tokens) in localStorage so
 * returning on the same phone is automatic. The token is still the only key:
 * clearing storage just means opening the link again.
 */
export type Seat = { kind: "player" | "host"; token: string; code: string; eventName: string; name?: string; avatar?: string; expiresAt: string; savedAt: number };

const KEY = "partyroom:seats:v1";

export function getSeats(): Seat[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Seat[];
    const now = Date.now();
    return raw.filter((s) => new Date(s.expiresAt).getTime() > now).sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export function saveSeat(seat: Omit<Seat, "savedAt">) {
  try {
    const rest = getSeats().filter((s) => s.token !== seat.token);
    localStorage.setItem(KEY, JSON.stringify([{ ...seat, savedAt: Date.now() }, ...rest].slice(0, 20)));
  } catch {}
}

export function forgetSeat(token: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(getSeats().filter((s) => s.token !== token)));
  } catch {}
}

export const seatHref = (s: Pick<Seat, "kind" | "token">) => (s.kind === "host" ? `/h/${s.token}` : `/p/${s.token}`);
