import type { Metadata } from "next";
import { PenLine, Rss } from "lucide-react";
import { BlogBrowser } from "@/components/blog/BlogBrowser";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { getPublishedPosts } from "@/lib/blog/server";

const description = "Longer reads on AI in plain English: guides, experiments and what we're learning along the way.";

export const metadata: Metadata = {
  title: "Blog",
  description,
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog", description, url: "/blog", type: "website" },
};

export default async function BlogPage() {
  // Cached for everyone: refreshed every 10 minutes, and straight away when a post is published.
  const posts = await getPublishedPosts();

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <PageHeader eyebrow="Blog" title="Notes from the AI journey" description={description} />
      <Reveal className="-mt-6 mb-12">
        <ButtonLink href="/blog/rss.xml" variant="secondary" className="px-4 py-2">
          <Rss className="size-4" aria-hidden /> Blog feed
        </ButtonLink>
      </Reveal>

      {posts.length === 0 ? (
        <Reveal className="rounded-3xl border border-dashed border-border px-6 py-16 text-center">
          <PenLine className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-4 font-display text-xl font-bold text-foreground">The first posts are on their way</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Nothing published yet. Meanwhile, the lessons and the news are all here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/learn">Start learning</ButtonLink>
            <ButtonLink href="/news" variant="secondary">
              Read the news
            </ButtonLink>
          </div>
        </Reveal>
      ) : (
        <BlogBrowser posts={posts} />
      )}
    </div>
  );
}
