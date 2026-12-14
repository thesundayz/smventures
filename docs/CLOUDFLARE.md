# smventures.id on Cloudflare

Branch `pindah-cloudflare`. `main` still deploys to Vercel, which stays as the fallback.

## How it is served

- `next build` with `output: "export"` writes the whole site to `out/`. `scripts/postbuild-cloudflare.mjs`
  then copies the English pages (`out/en/**`) to the root, puts the English 404 at `out/404.html`, and
  writes `out/_redirects` (`/en/...` → unprefixed address, 308). On Vercel the same job was done by
  the redirects and rewrites in `next.config.ts`.
- Workers static assets serve `out/` (`wrangler.jsonc`). Unknown addresses get the nearest `404.html`,
  so `/id/...` gets the Indonesian 404.
- Only `/api/*` runs the Worker (`worker/index.ts`). `POST /api/contact` is `worker/contact.ts`, which was
  `app/api/contact/route.ts` on Vercel. Static files do not count as Worker requests, so this stays
  on the Workers Free plan.
- Images: `images.unoptimized` (no Image Optimization server). The logo comes from Cloudinary's CDN.

## Commands

```sh
npm run build:cloudflare     # next build + postbuild → out/
npm run preview:cloudflare   # wrangler dev on http://localhost:8787
npm run deploy:cloudflare    # build + wrangler deploy (needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID)
```

The contact form needs `RESEND_API_KEY` and `CONTACT_TO` as Worker secrets (`wrangler secret put …`).
Neither is set on Vercel, so on both hosts the form says it isn't switched on yet (503) and points
to LinkedIn.

## Domains

`smventures.id` and `www.smventures.id` keep their A records (`76.76.21.21`, Vercel) in the Cloudflare zone,
now **proxied**. The zone routes in `wrangler.jsonc` (`smventures.id/*`, `www.smventures.id/*`) send that
traffic to the Worker. The zone setting *Always Use HTTPS* is on, so `http://` redirects to `https://`
as on Vercel; other hosts in the zone are DNS-only and unaffected.

## Going back to Vercel

The Vercel project `smventures` keeps building `main`. To send traffic back:

1. Cloudflare › smventures.id › DNS: set the A records of `smventures.id` and `www.smventures.id` to
   **DNS only** (grey cloud). Traffic goes straight to Vercel again within the TTL (≈5 minutes).
2. Optional: remove the two Worker routes (Workers & Pages › smventures › Settings › Domains & Routes) and
   set *Always Use HTTPS* back to off (its value before the move).
