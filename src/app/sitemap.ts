import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/create", "/join"].map((path) => ({ url: new URL(path, base).toString(), changeFrequency: "weekly", priority: path === "/" ? 1 : 0.6 }));
}
