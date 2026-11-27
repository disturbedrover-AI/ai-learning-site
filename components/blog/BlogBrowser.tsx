"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { BlogListItem } from "@/lib/blog/model";
import { Chip } from "@/components/ui/Chip";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { PostCard } from "./PostParts";

/** /blog: search and category filter over all published posts (newest first). */
export function BlogBrowser({ posts }: { posts: BlogListItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const categories = [...new Set(posts.map((p) => p.category).filter((c): c is string => !!c))].sort((a, b) =>
    a.localeCompare(b),
  );
  const q = query.trim().toLowerCase();
  const shown = posts.filter(
    (p) =>
      (!category || p.category === category) &&
      (!q || [p.title, p.excerpt, p.category ?? "", ...p.tags].some((t) => t.toLowerCase().includes(q))),
  );
  const filtering = !!(q || category);
  // The newest post leads, larger, unless the visitor is searching or filtering.
  const lead = filtering ? undefined : shown[0];
  const rest = filtering ? shown : shown.slice(1);

  return (
    <div>
      <div className="space-y-3">
        <div className="relative max-w-md">
          <label htmlFor="blog-search" className="sr-only">
            Search the blog
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts"
            className="w-full rounded-full border border-border bg-surface py-3 pr-4 pl-11 text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </div>
        {categories.length > 0 && (
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
            <Chip active={category === null} onClick={() => setCategory(null)}>
              All posts
            </Chip>
            {categories.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {shown.length} {shown.length === 1 ? "post" : "posts"}
      </p>

      {shown.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-dashed border-border px-5 py-10 text-center text-muted">
          No posts match. Try another word or category.
        </p>
      ) : (
        // Re-keyed on each filter change, so the matching cards fade in afresh.
        <Stagger key={`${q}|${category}`} className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {lead && (
            <StaggerItem className="sm:col-span-2 lg:col-span-3">
              <PostCard post={lead} size="large" priority headingLevel="h2" wide />
            </StaggerItem>
          )}
          {rest.map((post) => (
            <StaggerItem key={post.id}>
              <PostCard post={post} headingLevel="h2" />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}
