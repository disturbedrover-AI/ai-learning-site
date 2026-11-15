import { getRadar } from "@/lib/radar";
import { site } from "@/lib/site";
import { RADAR_CATEGORIES } from "@/lib/taxonomy";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * /news/radar.xml: the Radar's aggregated headlines as an RSS feed. Each item is the
 * title, a short snippet and a link to the original source (never the full article).
 * Uses the same cached Radar data as /news, refreshed at most once an hour.
 */
export async function GET() {
  const radar = await getRadar();
  const homepage = new Map(radar.sources.map((s) => [s.name, s.homepage]));
  const items = radar.items
    .map(
      (item) => `    <item>
      <title>${escape(item.title)}</title>
      <link>${escape(item.link)}</link>
      <guid isPermaLink="true">${escape(item.link)}</guid>
      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>
      <category>${escape(RADAR_CATEGORIES[item.category].label)}</category>
      <source url="${escape(homepage.get(item.source) ?? item.link)}">${escape(item.source)}</source>${
        item.snippet ? `\n      <description>${escape(item.snippet)}</description>` : ""
      }
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(site.name)}: Radar</title>
    <link>${site.url}/news</link>
    <atom:link href="${site.url}/news/radar.xml" rel="self" type="application/rss+xml" />
    <description>${escape("Fresh AI headlines from the labs' blogs, researchers and the community, collected automatically.")}</description>
    <language>en</language>
    <lastBuildDate>${new Date(radar.fetchedAt).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
