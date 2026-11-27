/**
 * The Blog's content model, shared by the server (pages, actions) and the browser
 * (the Lab editor). Posts live in Supabase (supabase/migrations/20261119120000_blog.sql),
 * images in its Storage bucket "blog".
 */
import { HUES, type Hue } from "@/lib/levels";

export const BLOG_STATUSES = {
  draft: { label: "Draft" },
  published: { label: "Published" },
} as const;
export type BlogStatus = keyof typeof BLOG_STATUSES;

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover_image_url: string | null;
  category: string | null;
  tags: string[];
  status: BlogStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  source_url: string | null;
  reading_minutes: number;
};

/** A post in lists (everything but the text). */
export type BlogListItem = Omit<BlogPost, "body">;

/** What the editor sends to save. `id` is missing for a new post. */
export type BlogPostInput = {
  id?: string;
  title: string;
  excerpt: string;
  body: string;
  coverImageUrl: string;
  category: string;
  tags: string[];
  published: boolean;
};

/** Storage bucket for blog images (cover images and pictures in posts). */
export const BLOG_BUCKET = "blog";
/** Largest image the bucket accepts (also set on the bucket itself). */
export const BLOG_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const BLOG_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];

/** A category's colour: the same category always gets the same one of the four palette hues. */
export function categoryHue(category: string): Hue {
  let hash = 0;
  for (const ch of category.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return HUES[hash % 4];
}

export const formatPostDate = (iso: string, style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
