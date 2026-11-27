import Image from "next/image";
import { supabaseUrl } from "@/lib/supabase/config";

/**
 * A post's cover image, filling its (positioned, sized) parent. Images in the blog's
 * Supabase bucket are resized by Next (see images.remotePatterns in next.config.ts);
 * any other address is shown as is.
 */
export function BlogCover({
  src,
  alt = "",
  sizes,
  priority = false,
  className = "",
}: {
  src: string;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const ours = !!supabaseUrl && src.startsWith(`${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/blog/`);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!ours}
      className={`object-cover ${className}`}
    />
  );
}
