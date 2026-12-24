/**
 * The blog's content model (#32, slice 4): Emdash `posts` entries as either a
 * snippet (a thing to run, with a line on what it does) or a post. Pure; the
 * queries live in blog-data.ts.
 */

export const KINDS = ['snippet', 'post'] as const
export type Kind = (typeof KINDS)[number]

export const RUN_LANGS = ['sh', 'fish', 'ts', 'json', 'yaml', 'toml'] as const
export type RunLang = (typeof RUN_LANGS)[number]

export interface BlogTag {
    slug: string
    label: string
}

export interface BlogEntry {
    slug: string
    title: string
    kind: Kind
    summary: string
    /** Command or config to copy; empty when there is none. */
    run: string
    runLang: RunLang
    published: Date | null
    updated: Date | null
    tags: BlogTag[]
    /** Portable Text blocks. */
    content: unknown[]
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const date = (value: unknown) => {
    if (!(value instanceof Date) && typeof value !== 'string') return null
    const out = new Date(value)
    return Number.isNaN(out.getTime()) ? null : out
}

export const parseKind = (value: unknown): Kind | null =>
    KINDS.find((k) => k === value) ?? null

/**
 * An Emdash entry as the blog reads it. Every field is optional on the way
 * in: a database set up before these fields existed still renders.
 */
export function toBlogEntry(entry: { id: string; data: object }): BlogEntry {
    // Emdash types data from the local database's schema, which may be older.
    const data = entry.data as Record<string, unknown>
    const terms = data.terms as { tag?: BlogTag[] } | undefined
    return {
        slug: entry.id,
        title: text(data.title) || entry.id,
        kind: parseKind(data.kind) ?? 'post',
        summary: text(data.summary) || text(data.excerpt),
        run: typeof data.run === 'string' ? data.run.trimEnd() : '',
        runLang: RUN_LANGS.find((l) => l === data.run_lang) ?? 'sh',
        published: date(data.publishedAt),
        updated: date(data.updatedAt),
        tags: (terms?.tag ?? []).map(({ slug, label }) => ({ slug, label })),
        content: Array.isArray(data.content) ? data.content : [],
    }
}

export const isoDay = (value: Date) => value.toISOString().slice(0, 10)

export interface MonthGroup {
    label: string
    entries: BlogEntry[]
}

/** Consecutive entries by month, in the order given (newest first). */
export function groupByMonth(entries: readonly BlogEntry[]): MonthGroup[] {
    const groups: MonthGroup[] = []
    for (const entry of entries) {
        const label =
            entry.published?.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
            }) ?? 'Undated'
        const last = groups.at(-1)
        if (last?.label === label) last.entries.push(entry)
        else groups.push({ label, entries: [entry] })
    }
    return groups
}

/** The header nav, with Blog after the first link once an entry exists. */
export function withBlogLink<T extends { url: string; label: string }>(
    nav: readonly T[],
    hasEntries: boolean,
): (T | { url: string; label: string })[] {
    if (!hasEntries) return [...nav]
    return nav.toSpliced(1, 0, { url: '/blog', label: 'Blog' } as T)
}

export function articleSchema(
    entry: BlogEntry,
    origin: string,
    author: string,
) {
    const url = `${origin}/blog/${entry.slug}`
    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: entry.title,
        ...(entry.summary && { description: entry.summary }),
        url,
        mainEntityOfPage: url,
        ...(entry.published && {
            datePublished: entry.published.toISOString(),
        }),
        ...(entry.updated && { dateModified: entry.updated.toISOString() }),
        author: { '@type': 'Person', name: author, url: `${origin}/` },
    }
}
