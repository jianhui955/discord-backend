import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 上层目录还有一个 package-lock.json，明确指定项目根目录，避免 Next 猜错
  outputFileTracingRoot: path.resolve(process.cwd()),
};

export default nextConfig;
