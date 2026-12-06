import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain <img> tags are used for design assets and signed Supabase URLs,
  // so the Next image optimiser (a metered resource on Vercel Hobby) stays off.
  images: { unoptimized: true },
  experimental: {
    // Client router cache for dynamic pages (admin panel speed,
    // 2026-12-06): dashboard → college → student → back used to
    // refetch everything from Supabase on EVERY navigation. With a
    // 60-second stale time, repeat visits and back-navigation render
    // instantly from the browser's cache on the desk machine. The
    // admin actions that change data (verify, live-photo capture,
    // registration toggle) call router.refresh(), which clears this
    // cache — so the desk never acts on stale verification state.
    staleTimes: { dynamic: 60 },
  },
};

export default nextConfig;
