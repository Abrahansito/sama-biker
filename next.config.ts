import type { NextConfig } from "next";
import { getSupabaseConfig, productImagesBucket } from "./src/lib/supabase/config";

const supabase = getSupabaseConfig();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  ...(supabase && {
    images: { remotePatterns: [new URL(`/storage/v1/object/public/${productImagesBucket}/**`, supabase.url)] },
  }),
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
