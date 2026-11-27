import type { NextConfig } from "next";

// Blog images are stored in Supabase Storage (bucket "blog"); let next/image resize them.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/blog/**`)] : [],
  },
  async redirects() {
    // Blog posts are listed on the Lab home (their editor lives at /lab/blog/<slug>/edit).
    return [{ source: "/lab/blog", destination: "/lab?kind=blog", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
