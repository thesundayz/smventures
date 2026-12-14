// Cloudflare Worker in front of the static export (out/). Static files are served by Workers
// static assets without running this script; only /api/* reaches it (run_worker_first in
// wrangler.jsonc). See docs/CLOUDFLARE.md.
import { POST, type ContactEnv } from './contact'

type Env = ContactEnv & { ASSETS: { fetch: (request: Request) => Promise<Response> } }

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/contact') {
      if (request.method === 'POST') return POST(request, env)
      return new Response(null, { status: 405, headers: { Allow: 'POST' } })
    }
    return env.ASSETS.fetch(request)
  },
}

export default worker
