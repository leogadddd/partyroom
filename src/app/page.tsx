import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";
import Landing from "./Landing";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Structured data so search engines understand Partyroom as a free web app. */
function jsonLd() {
  const url = siteUrl().toString();
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${url}#website`, url, name: "Partyroom", inLanguage: "en" },
      {
        "@type": "WebApplication",
        "@id": `${url}#app`,
        url,
        name: "Partyroom",
        description:
          "Free online Secret Santa generator and party games that run on everyone's phone. Make a room, share the QR code, play. No app, no sign-up.",
        applicationCategory: "GameApplication",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Requires a modern web browser",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "Secret Santa name draw on everyone's phone",
          "Wishlists with links",
          "Exclusion rules so couples don't draw each other",
          "Join with a QR code, no app or account needed",
          "TV mode: show the room and the live draw on a big screen",
        ],
        image: new URL("/opengraph-image", url).toString(),
      },
    ],
  };
}

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }} />
      <Landing />
    </>
  );
}
