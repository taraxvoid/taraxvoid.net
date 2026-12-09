import type { APIRoute } from 'astro'
import { allEntries } from '../../lib/blog-data'
import { rssXml } from '../../lib/blog-feeds'
import { siteConfig } from '../../site.config'

export const GET: APIRoute = async () => {
    const { entries } = await allEntries()
    if (entries.length === 0) return new Response(null, { status: 404 })
    const body = rssXml({
        title: `${siteConfig.name} blog`,
        description: siteConfig.description,
        origin: siteConfig.url,
        entries: entries.slice(0, 20),
    })
    return new Response(body, {
        headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
    })
}
