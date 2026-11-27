"use client";

import { getSupabaseBrowser } from "@/lib/supabase/client";
import { BLOG_BUCKET, BLOG_IMAGE_MAX_BYTES, BLOG_IMAGE_TYPES } from "@/lib/blog/model";

/**
 * Uploads an image to the Supabase Storage bucket "blog" with the owner's own
 * session (the bucket's rules allow only the owner to upload) and returns its
 * public address. `folder`: "covers" or "posts".
 */
export async function uploadBlogImage(file: File, folder: "covers" | "posts"): Promise<{ url: string } | { error: string }> {
  if (!BLOG_IMAGE_TYPES.includes(file.type)) return { error: "Use a PNG, JPEG, WebP, GIF or AVIF image." };
  if (file.size > BLOG_IMAGE_MAX_BYTES) return { error: "That image is larger than 5 MB. Try a smaller one." };
  const supabase = getSupabaseBrowser();
  if (!supabase) return { error: "Accounts aren't available right now." };

  const name = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "image";
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID().slice(0, 8)}-${name}.${ext}`;

  const { error } = await supabase.storage.from(BLOG_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    const message = /bucket not found/i.test(error.message)
      ? 'The "blog" storage bucket doesn\'t exist yet: run the blog migration in the Supabase SQL editor.'
      : error.message;
    return { error: `Couldn't upload the image: ${message}` };
  }
  return { url: supabase.storage.from(BLOG_BUCKET).getPublicUrl(path).data.publicUrl };
}
