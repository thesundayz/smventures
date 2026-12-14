// After `next build` (output: "export"), shape out/ for Workers static assets:
//  1. English lives at / with no prefix: copy out/en/** to the root (out/en.html → index.html)
//     without overwriting files the export already wrote there (_next, robots.txt, sitemap.xml…).
//  2. out/404.html = the English 404 (out/id/404.html serves /id/... on its own: Workers serve
//     the nearest 404.html).
//  3. out/_redirects: /en and every /en/<page> → the unprefixed address, 308, as next.config.ts
//     did on Vercel (RSS feeds too). Generated Open Graph images keep their /en/... address.
//  4. out/_headers: Content-Type for the Open Graph images (PNG without an extension) and RSS.
//  5. Pages that called notFound() at build time are removed so Workers answer 404.
// Replaces the redirects and rewrites of next.config.ts, which a static export cannot use.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = "out";
const EN = join(OUT, "en");
if (!existsSync(EN)) throw new Error("out/en is missing: run `next build` with output: \"export\" first");

// 0. With no published post, the export holds a placeholder insight (app/lib/insight-params.ts)
//    that renders the 404 page: remove its files so /insights/_none is an ordinary 404.
const NO_POSTS_SLUG = "_none";
let removed = 0;
(function sweep(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (dir.endsWith("/insights") && name.startsWith(NO_POSTS_SLUG)) {
      rmSync(p, { recursive: true, force: true });
      removed++;
    } else if (statSync(p).isDirectory()) sweep(p);
  }
})(OUT);

let copied = 0;
function copyTree(from, to) {
  for (const name of readdirSync(from)) {
    const src = join(from, name);
    const dest = join(to, name);
    if (statSync(src).isDirectory()) copyTree(src, dest);
    else if (!existsSync(dest)) {
      cpSync(src, dest);
      copied++;
    }
  }
}
copyTree(EN, OUT);
for (const ext of [".html", ".txt"]) {
  if (existsSync(join(OUT, `en${ext}`)) && !existsSync(join(OUT, `index${ext}`))) {
    cpSync(join(OUT, `en${ext}`), join(OUT, `index${ext}`));
    copied++;
  }
}
cpSync(join(EN, "404.html"), join(OUT, "404.html"));

const pages = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".html") && name !== "404.html") pages.push(relative(EN, p).slice(0, -".html".length));
    else if (name.endsWith(".xml")) pages.push(relative(EN, p));
  }
})(EN);
// 308 like Vercel's permanent redirects.
const lines = ["/en / 308", "/en/ / 308"];
for (const page of pages.sort()) {
  const path = page === "index" ? "" : page.replace(/\/index$/, "");
  lines.push(`/en/${path} /${path} 308`);
}
writeFileSync(join(OUT, "_redirects"), lines.join("\n") + "\n");

// 4. out/_headers: generated Open Graph images are PNG files without an extension; RSS feeds
//    keep the type their route handler set on Vercel.
writeFileSync(
  join(OUT, "_headers"),
  [
    "/*opengraph-image",
    "  Content-Type: image/png",
    "/insights/rss.xml",
    "  Content-Type: application/rss+xml; charset=utf-8",
    "/id/insights/rss.xml",
    "  Content-Type: application/rss+xml; charset=utf-8",
    "",
  ].join("\n"),
);

// 5. Pages that call notFound() at build time (e.g. /insights while no post is published) are
//    exported as an HTML shell with an empty body, like the 404 page itself. Remove that HTML so
//    Workers answer 404 with the nearest 404.html, as Vercel did. Their .txt payloads stay for
//    client-side navigation.
const EMPTY_BODY = '<body><div hidden=""><!--$--><!--/$--></div></body></html>';
let notFoundPages = 0;
(function prune(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) prune(p);
    else if (name.endsWith(".html") && name !== "404.html" && name !== "_not-found.html") {
      const html = readFileSync(p, "utf8");
      const body = html.slice(html.indexOf("<body")).replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/\s+/g, "");
      if (body === EMPTY_BODY.replace(/\s+/g, "")) {
        rmSync(p);
        notFoundPages++;
      }
    }
  }
})(OUT);

console.log(
  `postbuild-cloudflare: ${removed} placeholder entries removed, ${copied} files copied to the root, ` +
    `${lines.length} redirects, ${notFoundPages} not-found pages left to the 404 handler`,
);
