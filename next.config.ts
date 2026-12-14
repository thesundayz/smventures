import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare (branch pindah-cloudflare): a static export served by Workers static assets.
  // English lives at / with no prefix and Indonesian at /id (app/[lang]). The export writes
  // English under out/en; scripts/postbuild-cloudflare.mjs copies it to the root and writes
  // out/_redirects (/en/... → unprefixed address), replacing the redirects and rewrites that
  // next.config.ts had on Vercel. There is no redirect based on the browser's language.
  output: "export",
  images: {
    // No Image Optimization server in a static export: images are served as they are.
    unoptimized: true,
    remotePatterns: [
      // SMVC logo (Header, Footer)
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/ddr9t2l0o/**",
        search: "",
      },
    ],
  },
};

// Insights posts (content/insights/*.mdx). Plugins are named as strings for Turbopack;
// remark-frontmatter keeps the frontmatter block out of the rendered post.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-frontmatter"],
  },
});

export default withMDX(nextConfig);
