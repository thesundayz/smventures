import { notFound } from "next/navigation";

// Any other address under a language (/whatever, /id/whatever) shows that language's 404 page
// (app/[lang]/not-found.tsx) inside the site's header and footer.
//
// Static export (Cloudflare): only /en/404 and /id/404 are built. Workers static assets serve the
// nearest 404.html for any unknown address (not_found_handling "404-page" in wrangler.jsonc), and
// scripts/postbuild-cloudflare.mjs puts the English one at the root.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ missing: ["404"] }];
}

export default function Missing() {
  notFound();
}
