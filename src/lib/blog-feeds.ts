/** The blog as markdown and RSS (#32, slice 5), for agents and feed readers. */
import { type BlogEntry, isoDay } from './blog'
import { escapeHtml, portableTextToHtml } from './portable-text-html'

// A fence longer than any run of backticks inside it.
const fenced = (code: string, lang: string) => {
    const longest = Math.max(
        2,
        ...(code.match(/`+/g) ?? []).map((run) => run.length),
    )
    const fence = '`'.repeat(longest + 1)
    return `${fence}${lang}\n${code}\n${fence}`
}

/** One entry as markdown: frontmatter, the thing to run, then the body. */
export function entryMarkdown(
    entry: BlogEntry,
    origin: string,
    body: string,
): string {
    // JSON strings and arrays are valid YAML.
    const front = [
        `title: ${JSON.stringify(entry.title)}`,
        `kind: ${entry.kind}`,
        `summary: ${JSON.stringify(entry.summary)}`,
        entry.published && `date: ${isoDay(entry.published)}`,
        entry.updated && `updated: ${isoDay(entry.updated)}`,
        `tags: ${JSON.stringify(entry.tags.map((t) => t.slug))}`,
        `url: ${origin}/blog/${entry.slug}`,
    ].filter(Boolean)
    const parts = [
        `---\n${front.join('\n')}\n---`,
        entry.run && fenced(entry.run, entry.runLang),
        body.trim(),
    ].filter(Boolean)
    return `${parts.join('\n\n')}\n`
}

const cdata = (html: string) =>
    `<![CDATA[${html.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`

export interface RssOptions {
    title: string
    description: string
    origin: string
    entries: BlogEntry[]
}

/** RSS 2.0 with each entry's full content. */
export function rssXml({ title, description, origin, entries }: RssOptions) {
    const item = (entry: BlogEntry) => {
        const url = escapeHtml(`${origin}/blog/${entry.slug}`)
        const run = entry.run
            ? `<pre><code>${escapeHtml(entry.run)}</code></pre>\n`
            : ''
        return [
            '    <item>',
            `      <title>${escapeHtml(entry.title)}</title>`,
            `      <link>${url}</link>`,
            `      <guid isPermaLink="true">${url}</guid>`,
            entry.published &&
                `      <pubDate>${entry.published.toUTCString()}</pubDate>`,
            `      <description>${escapeHtml(entry.summary)}</description>`,
            `      <content:encoded>${cdata(run + portableTextToHtml(entry.content, origin))}</content:encoded>`,
            '    </item>',
        ]
            .filter(Boolean)
            .join('\n')
    }
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        `    <title>${escapeHtml(title)}</title>`,
        `    <link>${escapeHtml(`${origin}/blog`)}</link>`,
        `    <description>${escapeHtml(description)}</description>`,
        '    <language>en</language>',
        `    <atom:link href="${escapeHtml(`${origin}/blog/rss.xml`)}" rel="self" type="application/rss+xml" />`,
        ...entries.map(item),
        '  </channel>',
        '</rss>',
        '',
    ].join('\n')
}
