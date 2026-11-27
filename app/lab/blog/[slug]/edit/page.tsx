import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LabEditor } from "@/components/lab/LabEditor";
import { getBlogCategories, getPostForEditing } from "@/lib/blog/server";
import { requireLabOwner } from "@/lib/lab/server";
import "@/components/learn/lesson.css";
import "@/components/lab/lab.css";

export const metadata: Metadata = { title: "Edit blog post" };

export default function EditBlogPostPage(props: PageProps<"/lab/blog/[slug]/edit">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <Suspense fallback={<div className="mt-14 h-96 rounded-3xl border border-border bg-surface" />}>
        <EditPost params={props.params} />
      </Suspense>
    </div>
  );
}

async function EditPost({ params }: Pick<PageProps<"/lab/blog/[slug]/edit">, "params">) {
  const { slug } = await params;
  const access = await requireLabOwner(`/lab/blog/${slug}/edit`);
  const [post, categories] = await Promise.all([
    getPostForEditing(access.supabase, slug),
    getBlogCategories(access.supabase),
  ]);
  if (!post) notFound();
  return <LabEditor post={post} collections={[]} categories={categories} />;
}
