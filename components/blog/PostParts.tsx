import Link from "next/link";
import { Clock, PenLine } from "lucide-react";
import { hueStyle } from "@/lib/levels";
import { categoryHue, formatPostDate, type BlogListItem } from "@/lib/blog/model";
import { BlogCover } from "./BlogCover";

/** A post's category as a small chip in its colour. */
export function CategoryChip({ category }: { category: string }) {
  return (
    <span
      style={hueStyle(categoryHue(category))}
      className="inline-flex items-center rounded-full bg-level/10 px-2.5 py-0.5 text-xs font-semibold text-level"
    >
      {category}
    </span>
  );
}

/** Date and reading time. */
export function PostMeta({ post, className = "" }: { post: BlogListItem; className?: string }) {
  return (
    <span className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted ${className}`}>
      {post.published_at && <time dateTime={post.published_at}>{formatPostDate(post.published_at, "short")}</time>}
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden /> {post.reading_minutes} min read
      </span>
    </span>
  );
}

/** The cover, or a quiet placeholder in the category's colour when a post has none. */
export function CoverFrame({
  post,
  sizes,
  priority,
  className = "",
}: {
  post: BlogListItem;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      style={hueStyle(post.category ? categoryHue(post.category) : "accent")}
      className={`relative overflow-hidden bg-level/10 ${className}`}
    >
      {post.cover_image_url ? (
        <BlogCover
          src={post.cover_image_url}
          sizes={sizes}
          priority={priority}
          className="transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      ) : (
        <PenLine className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-level/60" aria-hidden />
      )}
    </div>
  );
}

/**
 * A post card. `size`: "large" (the featured one: big cover, larger title) or
 * "small". `wide`: on large screens, cover on the left and text on the right
 * (for a card that spans the full width). The title link covers the whole card.
 */
export function PostCard({
  post,
  size = "small",
  priority = false,
  headingLevel = "h3",
  wide = false,
}: {
  post: BlogListItem;
  size?: "large" | "small";
  priority?: boolean;
  headingLevel?: "h2" | "h3";
  wide?: boolean;
}) {
  const Heading = headingLevel;
  const large = size === "large";
  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl ${wide ? "lg:flex-row" : ""} border border-border bg-surface transition-[border-color,box-shadow] hover:border-accent/50 hover:ring-4 hover:ring-accent/10`}
    >
      <CoverFrame
        post={post}
        priority={priority}
        sizes={large ? "(min-width: 1024px) 760px, 100vw" : "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"}
        className={`aspect-[16/9] ${
          wide
            ? "lg:aspect-auto lg:min-h-80 lg:w-3/5 lg:shrink-0"
            : large
              ? "lg:aspect-auto lg:min-h-72 lg:flex-1" // fills the height when the card is stretched
              : ""
        }`}
      />
      <div className={`flex flex-col ${large && !wide ? "" : "flex-1"} ${large ? "p-6 sm:p-8" : "p-5"} ${wide ? "lg:justify-center" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          {post.category && <CategoryChip category={post.category} />}
          <PostMeta post={post} />
        </div>
        <Heading
          className={`mt-3 font-display leading-tight font-bold text-foreground ${large ? "text-3xl sm:text-4xl" : "text-xl"}`}
        >
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:rounded-3xl group-hover:text-accent">
            {post.title}
          </Link>
        </Heading>
        {post.excerpt && (
          <p className={`mt-2 text-muted ${large ? "text-lg leading-relaxed sm:line-clamp-3" : "line-clamp-3 text-sm"}`}>
            {post.excerpt}
          </p>
        )}
      </div>
    </article>
  );
}
