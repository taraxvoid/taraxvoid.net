import { describe, expect, test } from 'vitest'
import type { BlogEntry } from '../../src/lib/blog'
import { entryMarkdown, rssXml } from '../../src/lib/blog-feeds'
import { portableTextToHtml } from '../../src/lib/portable-text-html'

const entry = (over: Partial<BlogEntry> = {}): BlogEntry => ({
    slug: 'pin',
    title: 'Pin: "every" action',
    kind: 'snippet',
    summary: 'Pins <every> action & more.',
    run: 'aube run lint',
    runLang: 'sh',
    published: new Date('2026-12-07T10:00:00Z'),
    updated: null,
    tags: [{ slug: 'ci', label: 'CI' }],
    content: [],
    ...over,
})

const block = (text: string, over: object = {}) => ({
    _type: 'block',
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', text, marks: [] }],
    ...over,
})

describe('entryMarkdown', () => {
    test('has frontmatter, the thing to run, then the body', () => {
        expect(
            entryMarkdown(entry(), 'https://example.com', 'Body text.'),
        ).toBe(`---
title: "Pin: \\"every\\" action"
kind: snippet
summary: "Pins <every> action & more."
date: 2026-12-07
tags: ["ci"]
url: https://example.com/blog/pin
---

\`\`\`sh
aube run lint
\`\`\`

Body text.
`)
    })

    test('fences a command that itself contains a fence', () => {
        const md = entryMarkdown(
            entry({ run: 'cat <<EOF\n```\nEOF' }),
            'https://example.com',
            '',
        )
        expect(md).toContain('````sh\ncat <<EOF\n```\nEOF\n````\n')
    })
})

describe('portableTextToHtml', () => {
    test('renders styles, marks and links, escaping text', () => {
        const html = portableTextToHtml([
            block('A <b>', { style: 'h2' }),
            {
                _type: 'block',
                style: 'normal',
                markDefs: [{ _key: 'l', _type: 'link', href: '/resume' }],
                children: [
                    { _type: 'span', text: 'bold', marks: ['strong'] },
                    { _type: 'span', text: ' link', marks: ['l'] },
                ],
            },
        ])
        expect(html).toBe(
            '<h2>A &lt;b&gt;</h2>\n<p><strong>bold</strong><a href="/resume"> link</a></p>',
        )
    })

    test('treats an unknown style or mark as plain text', () => {
        expect(
            portableTextToHtml([
                {
                    _type: 'block',
                    style: 'constructor',
                    children: [
                        { _type: 'span', text: 'x', marks: ['toString'] },
                    ],
                },
            ]),
        ).toBe('<p>x</p>')
    })

    test('makes paths absolute for a feed reader', () => {
        const blocks = [
            {
                _type: 'block',
                markDefs: [{ _key: 'l', _type: 'link', href: '/resume' }],
                children: [{ _type: 'span', text: 'cv', marks: ['l'] }],
            },
            { _type: 'image', asset: { meta: { storageKey: 'a.png' } } },
        ]
        expect(portableTextToHtml(blocks, 'https://example.com')).toBe(
            '<p><a href="https://example.com/resume">cv</a></p>\n<img src="https://example.com/_emdash/api/media/file/a.png" alt="">',
        )
    })

    test('drops script URLs', () => {
        const html = portableTextToHtml([
            {
                _type: 'block',
                markDefs: [
                    {
                        _key: 'l',
                        _type: 'link',
                        href: ' JavaScript:alert(1)',
                    },
                ],
                children: [{ _type: 'span', text: 'x', marks: ['l'] }],
            },
        ])
        expect(html).toBe('<p>x</p>')
    })

    test('nests lists and closes them', () => {
        const li = (text: string, level: number, listItem = 'bullet') =>
            block(text, { listItem, level })
        expect(
            portableTextToHtml([li('a', 1), li('b', 2, 'number'), li('c', 1)]),
        ).toBe('<ul><li>a<ol><li>b</li></ol></li><li>c</li></ul>')
    })

    test('renders code and skips blocks it does not know', () => {
        expect(
            portableTextToHtml([
                { _type: 'code', language: 'sh', code: 'a && b' },
                { _type: 'newsletterSignup' },
            ]),
        ).toBe('<pre><code>a &amp;&amp; b</code></pre>')
    })
})

describe('rssXml', () => {
    const xml = rssXml({
        title: 'Blog',
        description: 'Notes',
        origin: 'https://example.com',
        entries: [entry({ content: [block('Body ]]> here')] })],
    })

    test('links each item and carries the whole content', () => {
        expect(xml).toContain('<link>https://example.com/blog/pin</link>')
        expect(xml).toContain(
            '<pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate>',
        )
        expect(xml).toContain('<pre><code>aube run lint</code></pre>')
        expect(xml).toContain(
            '<description>Pins &lt;every&gt; action &amp; more.</description>',
        )
    })

    test('cannot be broken out of its CDATA section', () => {
        const raw = rssXml({
            title: 'Blog',
            description: 'Notes',
            origin: 'https://example.com',
            entries: [entry({ run: 'echo ]]>' })],
        })
        // The text is escaped, so only the closing marker ends the section.
        expect(xml).toContain('<p>Body ]]&gt; here</p>')
        expect(raw).not.toContain('echo ]]>')
    })
})
