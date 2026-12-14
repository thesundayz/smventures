import type { MetadataRoute } from "next";
import { BASE_URL } from "./lib/links";

// Static export (Cloudflare): written to out/ at build time.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
