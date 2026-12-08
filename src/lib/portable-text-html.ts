/**
 * Portable Text to plain HTML, for the RSS feed's full content (#32, slice
 * 5). Pages render through Emdash's components; this covers what a feed
 * reader can show and skips block types it doesn't know.
 */

interface Span {
    text?: string
    marks?: string[]
}

interface Block {
    _type?: string
    style?: string
    listItem?: string
    level?: number
    children?: Span[]
    markDefs?: { _key: string; _type: string; href?: string }[]
    code?: string
    alt?: string
    asset?: { url?: string; src?: string; meta?: { storageKey?: string } }
}

const ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
}

export const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c])

// http(s), mail, and paths or fragments on this site; nothing else. A feed is
// read away from the site, so paths get its origin.
const safeUrl = (url: string | undefined, origin: string) => {
    if (!url || !/^(https?:|mailto:|\/|#)/i.test(url)) return undefined
    return origin && url.startsWith('/') ? new URL(url, origin).href : url
}

// Where Emdash's own Image component finds a file.
const imageUrl = ({ asset }: Block) => {
    const key = asset?.meta?.storageKey
    return (
        asset?.url ||
        asset?.src ||
        (key ? `/_emdash/api/media/file/${encodeURIComponent(key)}` : undefined)
    )
}

// Own keys only: a style or mark named "constructor" is not a tag.
const lookup = (table: Record<string, string>, key: string) =>
    Object.hasOwn(table, key) ? table[key] : undefined

const DECORATORS: Record<string, string> = {
    strong: 'strong',
    em: 'em',
    code: 'code',
    underline: 'u',
    'strike-through': 's',
}

// A body h1 becomes an h2: the entry's title is the page's h1.
const STYLES: Record<string, string> = {
    h1: 'h2',
    h2: 'h2',
    h3: 'h3',
    h4: 'h4',
    h5: 'h5',
    h6: 'h6',
    blockquote: 'blockquote',
}

function inline(block: Block, origin: string): string {
    return (block.children ?? [])
        .map((span) => {
            let out = escapeHtml(span.text ?? '').replaceAll('\n', '<br>')
            for (const mark of span.marks ?? []) {
                const tag = lookup(DECORATORS, mark)
                if (tag) out = `<${tag}>${out}</${tag}>`
                const def = block.markDefs?.find((d) => d._key === mark)
                const href = safeUrl(def?.href, origin)
                if (href) out = `<a href="${escapeHtml(href)}">${out}</a>`
            }
            return out
        })
        .join('')
}

export function portableTextToHtml(
    blocks: readonly unknown[],
    origin = '',
): string {
    const parts: string[] = []
    // Open lists, outermost first; each has one <li> open.
    const lists: string[] = []
    let list = ''
    const closeTo = (depth: number) => {
        while (lists.length > depth) list += `</li></${lists.pop()}>`
    }
    const flush = () => {
        closeTo(0)
        if (list) parts.push(list)
        list = ''
    }

    for (const block of blocks as Block[]) {
        if (block._type === 'block' && block.listItem) {
            const tag = block.listItem === 'number' ? 'ol' : 'ul'
            const level = Math.max(1, block.level ?? 1)
            closeTo(level)
            if (lists.length === level && lists[level - 1] !== tag) {
                closeTo(level - 1)
            }
            if (lists.length === level) list += '</li><li>'
            while (lists.length < level) {
                lists.push(tag)
                list += `<${tag}><li>`
            }
            list += inline(block, origin)
            continue
        }
        flush()
        if (block._type === 'block') {
            const tag = lookup(STYLES, block.style ?? '') ?? 'p'
            parts.push(`<${tag}>${inline(block, origin)}</${tag}>`)
        } else if (block._type === 'code') {
            parts.push(
                `<pre><code>${escapeHtml(block.code ?? '')}</code></pre>`,
            )
        } else if (block._type === 'image') {
            const src = safeUrl(imageUrl(block), origin)
            if (src) {
                const alt = escapeHtml(block.alt ?? '')
                parts.push(`<img src="${escapeHtml(src)}" alt="${alt}">`)
            }
        }
    }
    flush()
    return parts.join('\n')
}
