import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Private player/host links and the API never belong in search results. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/p/", "/h/", "/api/", "/mockups", "/ended"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
