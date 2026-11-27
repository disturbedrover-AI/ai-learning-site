"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Globe, ImagePlus, Loader2, Lock, Trash2 } from "lucide-react";
import { BLOG_IMAGE_TYPES } from "@/lib/blog/model";
import { slide } from "@/lib/motion";
import { uploadBlogImage } from "./blogImages";

/**
 * The Publish switch for a blog post. Flipping it saves straight away: on → the post
 * is public on /blog (the first time, it gets today's publish date); off → back to a
 * private draft.
 */
export function BlogPublishToggle({
  published,
  busy,
  readingMinutes,
  onChange,
}: {
  published: boolean;
  busy: boolean;
  readingMinutes?: number;
  onChange: (published: boolean) => void;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={published}
        aria-label="Published"
        disabled={busy}
        onClick={() => {
          if (published && !window.confirm("Unpublish this post? It disappears from the blog until you publish it again.")) return;
          onChange(!published);
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-60 ${
          published ? "border-accent bg-accent" : "border-border bg-background"
        }`}
      >
        <motion.span
          layout
          transition={slide}
          className={`absolute size-4.5 rounded-full ${published ? "right-0.5 bg-accent-foreground" : "left-0.5 bg-muted"}`}
        />
      </button>
      <span className="flex items-center gap-1.5 text-sm text-foreground">
        {published ? <Globe className="size-4 text-accent" aria-hidden /> : <Lock className="size-4 text-muted" aria-hidden />}
        {published ? "Published: anyone can read it on the blog" : "Draft: only you can see it"}
      </span>
      {readingMinutes ? <span className="text-xs text-muted">· {readingMinutes} min read</span> : null}
    </div>
  );
}

/** Cover image: upload (to the "blog" storage bucket), replace or remove. */
export function BlogCoverField({
  url,
  onChange,
  onError,
}: {
  url: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const result = await uploadBlogImage(file, "covers");
    setUploading(false);
    if ("error" in result) onError(result.error);
    else onChange(result.url);
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      {url ? (
        <div className="relative aspect-[16/9] w-48 overflow-hidden rounded-xl border border-border bg-background">
          <Image src={url} alt="Cover image" fill sizes="192px" unoptimized className="object-cover" />
        </div>
      ) : (
        <div className="flex aspect-[16/9] w-48 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted">
          No cover yet
        </div>
      )}
      <div className="flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm text-foreground transition-colors hover:border-accent disabled:opacity-60"
        >
          {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
          {uploading ? "Uploading…" : url ? "Replace image" : "Upload image"}
        </button>
        {url && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
          >
            <Trash2 className="size-4" aria-hidden /> Remove cover
          </button>
        )}
        <p className="text-xs text-muted">PNG, JPEG, WebP, GIF or AVIF, up to 5 MB. Wide images (16:9) look best.</p>
      </div>
      <input
        ref={input}
        type="file"
        accept={BLOG_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
