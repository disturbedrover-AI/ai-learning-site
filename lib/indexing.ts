/**
 * SITE_INDEXING=true lets search engines index the Blog (robots.txt, the sitemap and
 * each blog page's "robots" tag follow it). Leave it out (or "false") to keep the
 * Blog out of search results, e.g. while you're writing the first posts.
 * The rest of the site isn't affected by it (see app/robots.ts).
 */
export const siteIndexing = process.env.SITE_INDEXING === "true";

/** The "robots" metadata for pages controlled by SITE_INDEXING. */
export const indexingRobots = siteIndexing
  ? { index: true, follow: true }
  : { index: false, follow: true, googleBot: { index: false, follow: true } };
