import { describe, expect, test } from 'vitest'
import {
    articleSchema,
    type BlogEntry,
    groupByMonth,
    parseKind,
    toBlogEntry,
    withBlogLink,
} from '../../src/lib/blog'

const entry = (over: Partial<BlogEntry> = {}): BlogEntry => ({
    slug: 'a',
    title: 'A',
    kind: 'post',
    summary: 'About a',
    run: '',
    runLang: 'sh',
    published: new Date('2026-12-07T10:00:00Z'),
    updated: null,
    tags: [],
    content: [],
    ...over,
})

describe('toBlogEntry', () => {
    test('reads the blog fields', () => {
        const out = toBlogEntry({
            id: 'pin-actions',
            data: {
                title: 'Pin actions',
                kind: 'snippet',
                summary: ' Pins every action. ',
                run: 'gh actions-lock lock\n',
                run_lang: 'fish',
                publishedAt: new Date('2026-12-01T00:00:00Z'),
                terms: { tag: [{ slug: 'ci', label: 'CI' }] },
            },
        })
        expect(out).toMatchObject({
            slug: 'pin-actions',
            title: 'Pin actions',
            kind: 'snippet',
            summary: 'Pins every action.',
            run: 'gh actions-lock lock',
            runLang: 'fish',
            tags: [{ slug: 'ci', label: 'CI' }],
        })
    })

    test('survives a database without the new fields', () => {
        const out = toBlogEntry({
            id: 'old',
            data: { title: 'Old', excerpt: 'From before' },
        })
        expect(out).toMatchObject({
            kind: 'post',
            summary: 'From before',
            run: '',
            runLang: 'sh',
            published: null,
            tags: [],
            content: [],
        })
    })

    test('ignores values outside the allowed choices', () => {
        const out = toBlogEntry({
            id: 'x',
            data: { kind: 'rant', run_lang: '"><script>' },
        })
        expect(out.kind).toBe('post')
        expect(out.runLang).toBe('sh')
        expect(out.title).toBe('x')
    })
})

test('groupByMonth keeps order and names months in UTC', () => {
    const groups = groupByMonth([
        entry({ slug: 'c', published: new Date('2026-12-01T00:30:00Z') }),
        entry({ slug: 'b', published: new Date('2026-11-30T23:30:00Z') }),
        entry({ slug: 'a', published: new Date('2026-11-02T00:00:00Z') }),
    ])
    expect(groups.map((g) => [g.label, g.entries.map((e) => e.slug)])).toEqual([
        ['December 2026', ['c']],
        ['November 2026', ['b', 'a']],
    ])
})

test('parseKind accepts only the two kinds', () => {
    expect(parseKind('snippet')).toBe('snippet')
    expect(parseKind('post')).toBe('post')
    expect(parseKind('nope')).toBeNull()
    expect(parseKind(null)).toBeNull()
})

describe('withBlogLink', () => {
    const nav = [
        { url: '/resume', label: 'Resume' },
        { url: '/contact', label: 'Contact' },
    ]
    test('puts Blog after Resume once there is something to read', () => {
        expect(withBlogLink(nav, true).map((l) => l.label)).toEqual([
            'Resume',
            'Blog',
            'Contact',
        ])
    })
    test('says nothing about a blog until then', () => {
        expect(withBlogLink(nav, false)).toEqual(nav)
    })
})

test('articleSchema describes a post', () => {
    expect(
        articleSchema(
            entry({ updated: new Date('2026-12-08T00:00:00Z') }),
            'https://taraxvoid.com',
            'Tara',
        ),
    ).toMatchObject({
        '@type': 'BlogPosting',
        headline: 'A',
        description: 'About a',
        url: 'https://taraxvoid.com/blog/a',
        datePublished: '2026-12-07T10:00:00.000Z',
        dateModified: '2026-12-08T00:00:00.000Z',
        author: { '@type': 'Person', name: 'Tara' },
    })
})
