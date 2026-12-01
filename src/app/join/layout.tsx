import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Join a room",
  description: "Got a room code? Join your friends' Secret Santa or party game on your phone. No app, no sign-up.",
  alternates: { canonical: "/join" },
  openGraph: { url: "/join" },
};

export default function JoinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
