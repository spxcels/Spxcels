import { join } from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Prisma external (correct)
  serverExternalPackages: ["@prisma/client", "prisma"],

  // Next.js monorepo tracing
  outputFileTracingRoot: join(__dirname, "../../"),

  turbopack: {
    root: join(__dirname, "../../"),
  },

  webpack(config) {
    return config;
  },

  /* ================= IMAGES ================= */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;