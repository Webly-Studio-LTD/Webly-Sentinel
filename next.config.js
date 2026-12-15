/** @type {import('next').NextConfig} */
const nextConfig = {
  // Native image libraries for blog hero cards (lib/post-image.ts): load them
  // from node_modules at runtime rather than through webpack.
  serverExternalPackages: ["@resvg/resvg-js", "sharp", "satori"],
};

module.exports = nextConfig;
