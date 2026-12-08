import type { APIRoute } from 'astro'
import { allEntries } from '../lib/blog-data'
import { contextOrigin } from '../lib/context'
import { llmsTxt } from '../lib/discovery'
import { siteConfig } from '../site.config'

// https://llmstxt.org, per context (src/lib/discovery.ts). A context that
// keeps out of search has none.
export const GET: APIRoute = async ({ url, locals }) => {
    if (!locals.context.indexable) return new Response(null, { status: 404 })
    const body = llmsTxt({
        context: locals.context,
        origin: contextOrigin(url, locals.context, locals.production),
        contactEmail: siteConfig.contactEmail,
        extraPages: siteConfig.llmsPages,
        posts: locals.context.canonical ? (await allEntries()).entries : [],
    })
    return new Response(body, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
}
