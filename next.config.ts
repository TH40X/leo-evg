import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // The generated Prisma client + pg are server-only; keep them external
  // so Turbopack doesn't try to bundle native bits into the server build.
  serverExternalPackages: ["@prisma/client", "pg"],
};

export default nextConfig;
