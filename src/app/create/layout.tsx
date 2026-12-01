import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Start a Secret Santa room",
  description: "Create a free Secret Santa room in under a minute. Add players, set rules so couples don't draw each other, then share the QR code. No app, no sign-up.",
  alternates: { canonical: "/create" },
  openGraph: { url: "/create" },
};

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
