import type { Metadata } from "next";
import { indexingRobots } from "@/lib/indexing";

// Search engines may index the Blog only when SITE_INDEXING is on (lib/indexing.ts).
export const metadata: Metadata = {
  robots: indexingRobots,
  alternates: { types: { "application/rss+xml": [{ url: "/blog/rss.xml", title: "AI Learning: Blog" }] } },
};

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return children;
}
