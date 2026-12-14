// Static params for /[lang]/insights/[slug] and its Open Graph image: the posts this build shows
// (never drafts in production), each in its own language.
//
// A static export (Cloudflare) refuses an empty list, so with no published post there is one
// placeholder, NO_POSTS_SLUG, which renders the 404 page; scripts/postbuild-cloudflare.mjs
// removes its files from out/.
import { LANGS } from "@/app/i18n";
import { visibleInsights } from "@/app/lib/insights";

export const NO_POSTS_SLUG = "_none";

export function insightStaticParams(): { lang: string; slug: string }[] {
  const params = LANGS.flatMap((lang) => visibleInsights(lang).map((post) => ({ lang, slug: post.slug })));
  return params.length > 0 ? params : [{ lang: "en", slug: NO_POSTS_SLUG }];
}
