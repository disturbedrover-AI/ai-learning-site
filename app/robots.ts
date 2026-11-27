import type { MetadataRoute } from "next";
import { siteIndexing } from "@/lib/indexing";
import { site } from "@/lib/site";

/**
 * /robots.txt: everything public may be indexed; private areas may not. The Blog
 * only when SITE_INDEXING is on (lib/indexing.ts).
 */
export default function robots(): MetadataRoute.Robots {
  const disallow = ["/lab", "/account", "/login", "/auth", "/api", ...(siteIndexing ? [] : ["/blog"])];
  return {
    rules: { userAgent: "*", allow: "/", disallow },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
