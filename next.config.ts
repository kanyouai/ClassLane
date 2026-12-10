import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Only matters for local dev uploads (no Blob store). On Vercel, files
      // go straight from the browser to Vercel Blob instead.
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
