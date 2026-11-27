"use server";

/*
 * Everything the Lab changes goes through these server actions. Each one checks
 * the visitor's role on the server, and the database's row level security checks
 * again, so hiding a button is never the only protection.
 */
import { revalidatePath, updateTag } from "next/cache";
import { LessonBody } from "@/components/learn/LessonBody";
import { slugify } from "@/lib/headings";
import { getLabAccess, type LabAccess } from "@/lib/lab/server";
import { LAB_KINDS, LAB_STATUSES, RESERVED_SLUGS, type LabEntryInput } from "@/lib/lab/model";
import { BLOG_TAG } from "@/lib/blog/server";
import type { BlogPostInput, BlogStatus } from "@/lib/blog/model";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

// A signed-in visitor's access (the owner's, once checked below).
type OwnerAccess = Extract<LabAccess, { supabase: unknown }>;

/** The owner's session, or the reason this visitor can't make changes. */
async function ownerOnly(): Promise<{ ok: true; access: OwnerAccess } | { ok: false; error: string }> {
  const access = await getLabAccess();
  if (access.state === "owner") return { ok: true, access };
  return {
    ok: false,
    error:
      access.state === "unavailable"
        ? "Accounts are temporarily unavailable. Try again in a minute."
        : "Only the Lab owner can do that.",
  };
}

function cleanInput(input: LabEntryInput): LabEntryInput | string {
  const title = input.title.trim().slice(0, 200) || "Untitled";
  if (!(input.kind in LAB_KINDS)) return "Unknown kind.";
  if (!(input.status in LAB_STATUSES)) return "Unknown status.";
  const tags = [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
  const links = input.links
    .map((l) => ({ url: l.url.trim(), label: l.label.trim().slice(0, 200) }))
    .filter((l) => l.url);
  const badLink = links.find((l) => !/^https?:\/\/\S+$/i.test(l.url));
  if (badLink) return `Links must start with http:// or https:// ("${badLink.url}").`;
  return {
    ...input,
    title,
    body: input.body.slice(0, 200_000),
    tags,
    collection: input.collection.trim().slice(0, 80),
    links,
  };
}

/** A slug from the title that no other entry (or Lab page) uses. */
async function uniqueSlug(supabase: OwnerAccess["supabase"], title: string) {
  const base = slugify(title).split("-").slice(0, 8).join("-") || "entry";
  const { data } = await supabase.from("lab_entries").select("slug").like("slug", `${base}%`);
  const taken = new Set([...(data ?? []).map((r) => r.slug), ...RESERVED_SLUGS]);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** Create or update an entry (used by autosave and Ctrl/Cmd+S). */
export async function saveEntry(raw: LabEntryInput): Promise<Result<{ id: string; slug: string; updatedAt: string }>> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { access } = check;
  const input = cleanInput(raw);
  if (typeof input === "string") return { ok: false, error: input };
  const { supabase, user } = access;

  const fields = {
    kind: input.kind,
    title: input.title,
    body: input.body,
    status: input.status,
    tags: input.tags,
    collection: input.collection || null,
    pinned: input.pinned,
  };
  const saved = input.id
    ? await supabase.from("lab_entries").update(fields).eq("id", input.id).select("id, slug, updated_at").single()
    : await supabase
        .from("lab_entries")
        .insert({ ...fields, owner_id: user.id, slug: await uniqueSlug(supabase, input.title) })
        .select("id, slug, updated_at")
        .single();
  if (saved.error) return { ok: false, error: `Couldn't save: ${saved.error.message}` };

  // Links: replace the whole list.
  const id = saved.data.id as string;
  const removed = await supabase.from("lab_entry_links").delete().eq("entry_id", id);
  if (removed.error) return { ok: false, error: `Couldn't save links: ${removed.error.message}` };
  if (input.links.length) {
    const added = await supabase
      .from("lab_entry_links")
      .insert(input.links.map((l, position) => ({ entry_id: id, url: l.url, label: l.label || null, position })));
    if (added.error) return { ok: false, error: `Couldn't save links: ${added.error.message}` };
  }

  revalidatePath("/lab");
  return { ok: true, id, slug: saved.data.slug as string, updatedAt: saved.data.updated_at as string };
}

export async function deleteEntry(id: string): Promise<Result> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { access } = check;
  const { error } = await access.supabase.from("lab_entries").delete().eq("id", id);
  if (error) return { ok: false, error: `Couldn't delete: ${error.message}` };
  revalidatePath("/lab");
  return { ok: true };
}

/** The editor's live preview: the body rendered exactly as the entry page will show it. */
export async function previewBody(body: string) {
  if (!(await ownerOnly()).ok) return null;
  return <LessonBody source={body} file="this entry" safe />;
}

// ---- Blog posts ------------------------------------------------------------

const BLOG_NOT_SET_UP =
  "The blog isn't set up in Supabase yet: run supabase/migrations/20261119120000_blog.sql in the SQL editor.";

/** Supabase's "no such table" errors (the blog migration hasn't been run). */
const missingTable = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";

/** A slug from the title that no other post uses (`except`: the post being saved). */
async function uniqueBlogSlug(supabase: OwnerAccess["supabase"], title: string, except?: string) {
  const base = slugify(title).split("-").slice(0, 8).join("-") || "post";
  let query = supabase.from("blog_posts").select("slug").like("slug", `${base}%`);
  if (except) query = query.neq("id", except);
  const { data } = await query;
  const taken = new Set((data ?? []).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/**
 * Create or update a blog post. `published: true` makes it public (the first time,
 * the database records the publish date); false keeps it, or turns it back into, a
 * private draft. The address (slug) follows the title until the post is first
 * published, then stays fixed so links keep working.
 */
export async function saveBlogPost(raw: BlogPostInput): Promise<
  Result<{ id: string; slug: string; updatedAt: string; status: BlogStatus; publishedAt: string | null; readingMinutes: number }>
> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { supabase, user } = check.access;

  const title = raw.title.trim().slice(0, 200) || "Untitled";
  const cover = raw.coverImageUrl.trim();
  if (cover && !/^https:\/\/\S+$/i.test(cover)) return { ok: false, error: "The cover image must be an https:// address." };
  const fields = {
    title,
    excerpt: raw.excerpt.trim().slice(0, 400),
    body: raw.body.slice(0, 200_000),
    cover_image_url: cover || null,
    category: raw.category.trim().slice(0, 60) || null,
    tags: [...new Set(raw.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20),
    status: (raw.published ? "published" : "draft") as BlogStatus,
  };

  let wasPublished = false;
  let slug: string | undefined;
  if (raw.id) {
    const { data: current, error } = await supabase
      .from("blog_posts")
      .select("slug, status, published_at")
      .eq("id", raw.id)
      .maybeSingle();
    if (missingTable(error)) return { ok: false, error: BLOG_NOT_SET_UP };
    if (error || !current) return { ok: false, error: `Couldn't find this post${error ? `: ${error.message}` : "."}` };
    wasPublished = current.status === "published";
    // Never published yet: keep the address in step with the title.
    if (!current.published_at) {
      const next = await uniqueBlogSlug(supabase, title, raw.id);
      if (next !== current.slug) slug = next;
    }
  }

  const columns = "id, slug, updated_at, status, published_at, reading_minutes";
  const saved = raw.id
    ? await supabase
        .from("blog_posts")
        .update(slug ? { ...fields, slug } : fields)
        .eq("id", raw.id)
        .select(columns)
        .single()
    : await supabase
        .from("blog_posts")
        .insert({ ...fields, author_id: user.id, slug: await uniqueBlogSlug(supabase, title) })
        .select(columns)
        .single();
  if (missingTable(saved.error)) return { ok: false, error: BLOG_NOT_SET_UP };
  if (saved.error) return { ok: false, error: `Couldn't save: ${saved.error.message}` };

  // Public pages change only if the post is (or just stopped being) public: refresh them now.
  if (wasPublished || saved.data.status === "published") updateTag(BLOG_TAG);
  revalidatePath("/lab");
  return {
    ok: true,
    id: saved.data.id as string,
    slug: saved.data.slug as string,
    updatedAt: saved.data.updated_at as string,
    status: saved.data.status as BlogStatus,
    publishedAt: saved.data.published_at as string | null,
    readingMinutes: saved.data.reading_minutes as number,
  };
}

export async function deleteBlogPost(id: string): Promise<Result> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { data, error } = await check.access.supabase.from("blog_posts").delete().eq("id", id).select("status");
  if (error) return { ok: false, error: `Couldn't delete: ${error.message}` };
  if (data?.some((row) => row.status === "published")) updateTag(BLOG_TAG);
  revalidatePath("/lab");
  return { ok: true };
}

// ---- Access and members ---------------------------------------------------

export async function requestAccess(message: string): Promise<Result> {
  const access = await getLabAccess();
  if (access.state === "unavailable") return { ok: false, error: "Accounts are temporarily unavailable. Try again in a minute." };
  if (access.state !== "user") return { ok: false, error: "Sign in first." };
  const { error } = await access.supabase.rpc("lab_request_access", { p_message: message.trim() || null });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/lab");
  return { ok: true };
}

export async function inviteMember(email: string, role: "member" | "owner"): Promise<Result> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { access } = check;
  const { error } = await access.supabase.rpc("lab_invite", { p_email: email, p_role: role });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/lab/members");
  return { ok: true };
}

export async function removeMember(email: string): Promise<Result> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { access } = check;
  const { error } = await access.supabase.rpc("lab_remove", { p_email: email });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/lab/members");
  return { ok: true };
}

export async function decideRequest(userId: string, approve: boolean): Promise<Result> {
  const check = await ownerOnly();
  if (!check.ok) return check;
  const { access } = check;
  const { error } = await access.supabase.rpc("lab_decide_request", { p_user_id: userId, p_approve: approve });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/lab/members");
  return { ok: true };
}
