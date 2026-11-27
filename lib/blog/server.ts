import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseFetch, supabaseUrl } from "@/lib/supabase/config";
import type { BlogListItem, BlogPost } from "./model";

/*
 * Reading blog posts.
 * - Public pages read as an anonymous visitor (no cookies), so the database only ever
 *   returns published posts, and the results can be cached and shared by everyone:
 *   refreshed at most every 10 minutes, and straight away when the owner saves a
 *   published post (updateTag("blog") in app/lab/actions.tsx).
 *   These use Supabase's REST address with plain fetch rather than the Supabase
 *   library: the library pauses on a timer before each request, which Next's
 *   instant-navigation check mistakes for the page waiting on live data.
 * - The Lab uses the owner's own session (drafts included).
 */

/** Cache tag on every public blog read. */
export const BLOG_TAG = "blog";

const LIST_COLUMNS =
  "id,title,slug,excerpt,cover_image_url,category,tags,status,published_at,created_at,updated_at,source_url,reading_minutes";
const POST_COLUMNS = `${LIST_COLUMNS},body`;

/**
 * Cache settings: refreshed every 10 minutes when it worked; a failure (e.g. Supabase
 * paused) is retried after a minute. `stale` (how long a visitor's browser may reuse
 * it) stays at 5 minutes either way: anything shorter would stop Next from including
 * it in the instantly shown page shell.
 */
function cacheFor(ok: boolean) {
  cacheTag(BLOG_TAG);
  cacheLife({ stale: 300, revalidate: ok ? 600 : 60, expire: 86_400 });
}

/** Published posts matching `filters` (PostgREST query parameters), as an anonymous visitor. */
async function readPublished<T>(columns: string, filters: Record<string, string>): Promise<T[]> {
  const params = new URLSearchParams({ select: columns, status: "eq.published", ...filters });
  const response = await supabaseFetch(`${supabaseUrl}/rest/v1/blog_posts?${params}`, {
    headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}`, Accept: "application/json" },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? `HTTP ${response.status}`);
  }
  return (await response.json()) as T[];
}

/** All published posts, newest first (without their text). Empty if Supabase isn't set up or doesn't answer. */
export async function getPublishedPosts(): Promise<BlogListItem[]> {
  "use cache";
  if (!isSupabaseConfigured) {
    cacheFor(true);
    return [];
  }
  try {
    const posts = await readPublished<BlogListItem>(LIST_COLUMNS, { order: "published_at.desc" });
    cacheFor(true);
    return posts;
  } catch (error) {
    console.warn("[blog] Couldn't load posts:", (error as Error).message);
    cacheFor(false);
    return [];
  }
}

/** One published post with its text, or null. */
export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  "use cache";
  if (!isSupabaseConfigured) {
    cacheFor(true);
    return null;
  }
  try {
    const [post] = await readPublished<BlogPost>(POST_COLUMNS, { slug: `eq.${slug}`, limit: "1" });
    cacheFor(true);
    return post ?? null;
  } catch (error) {
    console.warn(`[blog] Couldn't load post "${slug}":`, (error as Error).message);
    cacheFor(false);
    return null;
  }
}

// ---- Owner (Lab) -----------------------------------------------------------

/** Every post, drafts included (the owner's session sees them all). Newest change first. */
export async function listAllPosts(supabase: SupabaseClient, q?: string): Promise<BlogListItem[]> {
  let query = supabase.from("blog_posts").select(LIST_COLUMNS);
  const text = q?.trim().replace(/[%_,()]/g, " ");
  if (text) query = query.or(`title.ilike.%${text}%,excerpt.ilike.%${text}%`);
  const { data, error } = await query.order("updated_at", { ascending: false });
  if (error) throw new Error(`Couldn't load blog posts: ${error.message}`);
  return (data ?? []) as BlogListItem[];
}

/** One post for the editor, or null. */
export async function getPostForEditing(supabase: SupabaseClient, slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabase.from("blog_posts").select(POST_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Couldn't load this post: ${error.message}`);
  return data as BlogPost | null;
}

/** Categories used so far (for the editor's suggestions). */
export async function getBlogCategories(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("blog_posts").select("category").not("category", "is", null);
  return [...new Set((data ?? []).map((r) => r.category as string))].sort((a, b) => a.localeCompare(b));
}
