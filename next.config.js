/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Native image libraries for blog hero cards (lib/post-image.ts): load them
    // from node_modules at runtime rather than through webpack.
    serverComponentsExternalPackages: ["@resvg/resvg-js", "sharp", "satori"],
  },
};

module.exports = nextConfig;
