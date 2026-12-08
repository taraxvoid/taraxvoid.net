import type { APIRoute } from 'astro'
import { decodeSlug, getEmDashEntry } from 'emdash'
import { portableTextToMarkdown } from 'emdash/client'
import { toBlogEntry } from '../../lib/blog'
import { entryMarkdown } from '../../lib/blog-feeds'
import { siteConfig } from '../../site.config'

export const GET: APIRoute = async ({ params }) => {
    const slug = decodeSlug(params.slug)
    const { entry: post } = slug
        ? await getEmDashEntry('posts', slug)
        : { entry: null }
    if (!slug || !post) return new Response(null, { status: 404 })
    const entry = toBlogEntry({ id: slug, data: post.data })
    const body = portableTextToMarkdown(
        entry.content as Parameters<typeof portableTextToMarkdown>[0],
    )
    return new Response(entryMarkdown(entry, siteConfig.url, body), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    })
}
