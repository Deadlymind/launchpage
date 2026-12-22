import type { NextConfig } from "next";

/** LaunchPage runs entirely in the browser: the build writes plain files to `out/` that any static host can serve. */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
