import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import { BlogCover } from "@/components/blog/BlogCover";
import { CategoryChip } from "@/components/blog/PostParts";
import { ShareLink } from "@/components/blog/ShareLink";
import { LessonBody } from "@/components/learn/LessonBody";
import { Lift } from "@/components/motion/Lift";
import { Reveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Tag } from "@/components/ui/Card";
import { formatPostDate, type BlogListItem } from "@/lib/blog/model";
import { getPublishedPost, getPublishedPosts } from "@/lib/blog/server";
import { indexingRobots } from "@/lib/indexing";
import { site } from "@/lib/site";
import "@/components/learn/lesson.css";

type Props = PageProps<"/blog/[slug]">;

export async function generateStaticParams() {
  const slugs = (await getPublishedPosts()).map((post) => ({ slug: post.slug }));
  // Next needs at least one entry; with no posts yet, a placeholder that shows "not found".
  // Posts published later are rendered on their first visit, then cached.
  return slugs.length ? slugs : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return {};
  const url = `${site.url}/blog/${post.slug}`;
  const images = post.cover_image_url ? [{ url: post.cover_image_url, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: post.excerpt || undefined,
    robots: indexingRobots,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: site.name,
      title: post.title,
      description: post.excerpt || undefined,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      section: post.category ?? undefined,
      tags: post.tags,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: post.title,
      description: post.excerpt || undefined,
      images: images?.map((i) => i.url),
    },
  };
}

export default function BlogPostPage(props: Props) {
  return (
    <Suspense>
      <BlogPostView params={props.params} />
    </Suspense>
  );
}

async function BlogPostView({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [post, all] = await Promise.all([getPublishedPost(slug), getPublishedPosts()]);
  if (!post) notFound();

  // Newest first, so the one before this in the list is newer.
  const index = all.findIndex((p) => p.id === post.id);
  const newer = index > 0 ? all[index - 1] : undefined;
  const older = index >= 0 ? all[index + 1] : undefined;

  return (
    <article className="pb-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Stagger className="pt-10 sm:pt-14">
          <StaggerItem>
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> All posts
            </Link>
          </StaggerItem>
          <StaggerItem>
            <div className="mt-10 flex flex-wrap items-center gap-2 text-sm text-muted">
              {post.category && <CategoryChip category={post.category} />}
              {post.published_at && <time dateTime={post.published_at}>{formatPostDate(post.published_at)}</time>}
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" aria-hidden /> {post.reading_minutes} min read
              </span>
            </div>
          </StaggerItem>
          <StaggerItem>
            <h1 className="mt-4 text-4xl leading-[1.05] font-bold text-foreground sm:text-5xl">{post.title}</h1>
          </StaggerItem>
          {post.excerpt && (
            <StaggerItem>
              <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{post.excerpt}</p>
            </StaggerItem>
          )}
        </Stagger>
      </div>

      {post.cover_image_url && (
        <Reveal still delay={0.1} className="mx-auto mt-10 max-w-5xl px-4 sm:px-6">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-border bg-surface">
            <BlogCover src={post.cover_image_url} alt="" sizes="(min-width: 1024px) 1024px, 100vw" priority />
          </div>
        </Reveal>
      )}

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal delay={0.15} className="mt-12">
          <div className="lesson-body">
            <LessonBody source={post.body} file={`blog post "${post.slug}"`} safe />
          </div>
        </Reveal>

        {post.source_url && (
          <Reveal className="mt-10">
            <a
              href={post.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent"
            >
              Originally published elsewhere <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </Reveal>
        )}

        <Reveal className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          {post.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          ) : (
            <span />
          )}
          <ShareLink url={`${site.url}/blog/${post.slug}`} title={post.title} />
        </Reveal>

        {(newer || older) && (
          <nav aria-label="More posts" className="mt-12 grid gap-4 sm:grid-cols-2">
            {older ? <Neighbour post={older} label="Older post" direction="previous" /> : <span className="hidden sm:block" />}
            {newer && <Neighbour post={newer} label="Newer post" direction="next" />}
          </nav>
        )}
      </div>
    </article>
  );
}

function Neighbour({ post, label, direction }: { post: BlogListItem; label: string; direction: "previous" | "next" }) {
  const next = direction === "next";
  return (
    <Lift>
      <Link
        href={`/blog/${post.slug}`}
        className={`group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent ${
          next ? "sm:items-end sm:text-right" : ""
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
          {!next && <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" aria-hidden />}
          {label}
          {next && <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />}
        </span>
        <span className="mt-1 font-display text-lg leading-snug font-bold text-foreground">{post.title}</span>
      </Link>
    </Lift>
  );
}
