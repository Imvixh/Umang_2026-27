import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain <img> tags are used for design assets and signed Supabase URLs,
  // so the Next image optimiser (a metered resource on Vercel Hobby) stays off.
  images: { unoptimized: true },
};

export default nextConfig;
