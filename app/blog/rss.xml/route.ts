import { site } from "@/lib/site";
import { getPublishedPosts } from "@/lib/blog/server";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** /blog/rss.xml: published blog posts (title, excerpt, cover) as an RSS feed. Same cache as the blog pages. */
export async function GET() {
  const posts = await getPublishedPosts();
  const items = posts
    .map((post) => {
      const link = `${site.url}/blog/${post.slug}`;
      return `    <item>
      <title>${escape(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      ${post.published_at ? `<pubDate>${new Date(post.published_at).toUTCString()}</pubDate>` : ""}
      ${post.category ? `<category>${escape(post.category)}</category>` : ""}
      <description>${escape(post.excerpt)}</description>
      ${post.cover_image_url ? `<enclosure url="${escape(post.cover_image_url)}" length="0" type="image/${coverType(post.cover_image_url)}" />` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(site.name)}: Blog</title>
    <link>${site.url}/blog</link>
    <atom:link href="${site.url}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>${escape("Longer reads on AI in plain English.")}</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}

function coverType(url: string) {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase();
  return ext === "jpg" ? "jpeg" : ext && ["png", "jpeg", "webp", "gif", "avif"].includes(ext) ? ext : "jpeg";
}
