import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/blog/server";
import { getNews, getTools } from "@/lib/content";
import { getCourses, trackLessons } from "@/lib/courses";
import { siteIndexing } from "@/lib/indexing";
import { site } from "@/lib/site";

/**
 * /sitemap.xml: the public pages, built from the content files. Draft courses
 * (unless SHOW_DRAFTS is on) and the private Lab are never listed. The Blog (and
 * its published posts) only when SITE_INDEXING is on.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${site.url}${path}`;
  const courses = getCourses();
  const posts = siteIndexing ? await getPublishedPosts() : [];
  return [
    ...["/", "/learn", "/learn/glossary", "/news", "/tools", "/privacy", "/terms"].map((path) => ({ url: url(path) })),
    ...courses.flatMap((course) => [
      // A one-track course's own page just redirects to its track.
      ...(course.tracks.length > 1 ? [{ url: url(`/learn/${course.slug}`) }] : []),
      ...course.tracks.flatMap((track) => [
        { url: url(`/learn/${course.slug}/${track.slug}`) },
        ...trackLessons(track).map(({ lesson }) => ({ url: url(`/learn/${course.slug}/${track.slug}/${lesson.slug}`) })),
      ]),
    ]),
    ...getNews().map((item) => ({ url: url(`/news/${item.slug}`), lastModified: item.date })),
    ...getTools().map((tool) => ({ url: url(`/tools/${tool.slug}`), lastModified: tool.dateAdded })),
    ...(siteIndexing ? [{ url: url("/blog") }] : []),
    ...posts.map((post) => ({ url: url(`/blog/${post.slug}`), lastModified: post.updated_at })),
  ];
}
