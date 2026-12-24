/** Blog queries against Emdash; the shapes they return are in blog.ts. */
import { getEmDashCollection } from 'emdash'
import { type BlogEntry, toBlogEntry } from './blog'

// A personal blog: read everything, so month groups and the snippet filter
// are complete. Capped so a runaway collection can't stall a request.
const PAGE = 100
const MAX_PAGES = 10

export async function allEntries() {
    const entries: BlogEntry[] = []
    let cursor: string | undefined
    let cacheHint:
        | Awaited<ReturnType<typeof getEmDashCollection>>['cacheHint']
        | undefined
    for (let page = 0; page < MAX_PAGES; page++) {
        const result = await getEmDashCollection('posts', {
            orderBy: { published_at: 'desc' },
            limit: PAGE,
            cursor,
        })
        cacheHint ??= result.cacheHint
        entries.push(...result.entries.map(toBlogEntry))
        cursor = result.nextCursor
        if (!cursor) break
    }
    return { entries, cacheHint }
}

/** Whether anything is published: the blog stays hidden until then. */
export async function hasEntries() {
    const { entries, cacheHint } = await getEmDashCollection('posts', {
        limit: 1,
    })
    return { any: entries.length > 0, cacheHint }
}
