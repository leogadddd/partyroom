/** Avatar ids, shared by the client avatar pack and server-side validation. */
export const AVATAR_IDS = [
  "bear", "cat", "bunny", "puppy", "fox", "panda", "penguin", "frog",
  "owl", "mouse", "pig", "koala", "reindeer", "snowman", "elf", "santa",
  "gingerbread", "chick", "raccoon", "lion", "tiger", "monkey", "hamster", "polarbear",
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export const isAvatarId = (v: unknown): v is AvatarId => typeof v === "string" && (AVATAR_IDS as readonly string[]).includes(v);
