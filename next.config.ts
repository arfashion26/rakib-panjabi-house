import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Note: 'output: standalone' removed — Vercel handles output automatically.
  // Standalone mode can cause 'ENOENT: next-server.js.nft.json' errors on Vercel
  // when the build cache is stale. Vercel's default build output works better.
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow dev origin for preview environments
  allowedDevOrigins: ["*.space-z.ai", "*.vercel.app"],
  // Image optimization
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    minimumCacheTTL: 3600,
  },
  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  // Experimental features for performance & reverse proxy (Cloudflare + Hostinger)
  experimental: {
    optimizePackageImports: ["lucide-react", "@radix-ui/react-icons"],
    serverActions: {
      allowedOrigins: ["alrakib.com", "www.alrakib.com"],
    },
  },
};

export default nextConfig;
