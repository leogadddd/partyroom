import type { MetadataRoute } from "next";
import { GAMES } from "@/lib/games";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/create", "/join", "/terms", "/privacy", ...GAMES.map((g) => `/games/${g.id}`)].map((path) => ({
    url: new URL(path, base).toString(),
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
