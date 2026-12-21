import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: "dist",
  allowedDevOrigins: [
    "e2b.app",
    "*.e2b.app",
    "agent37.app",
    "*.agent37.app",
    "on.boat.dev",
    "*.on.boat.dev",
  ],
};

export default nextConfig;
