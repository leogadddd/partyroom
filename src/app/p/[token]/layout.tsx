import type { Metadata } from "next";

/** Private links: keep them out of search results and don't leak them as referrers. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PrivateLinkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
