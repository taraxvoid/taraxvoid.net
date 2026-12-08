import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { experience, location } from '../../src/data/resume'
import data from '../../src/data/resume.json'
import { parseResume } from '../../src/lib/resume-parse'

const markdown = readFileSync(
    new URL('../../public/resume.md', import.meta.url),
    'utf8',
)

// Personal contact details that must never appear in the vendored resume.
// Unanchored so they match inside larger blocks of text.
const FORBIDDEN = {
    email: /[^\s@]+@[^\s@]+\.[^\s@]+/,
    phone: /(?<!\d)(?:\+\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/,
    // US state code followed by a ZIP, e.g. "CA 94551" or "CA, 94551-1234"
    stateZip: /\b[A-Z]{2},?\s+\d{5}(?:-\d{4})?\b/,
} as const

describe('vendored resume stays redacted', () => {
    const haystack = `${JSON.stringify(data)}\n${markdown}`

    for (const [name, pattern] of Object.entries(FORBIDDEN)) {
        it(`never contains a ${name}`, () => {
            expect(haystack).not.toMatch(pattern)
        })
    }
})

describe('parseResume', () => {
    it('accepts the shape taraxvoid/resumes publishes', () => {
        expect(() => parseResume(data)).not.toThrow()
        const { highlights: _, ...withoutHighlights } = data as Record<
            string,
            unknown
        >
        expect(() => parseResume(withoutHighlights)).not.toThrow()
    })

    it('rejects anything else', () => {
        expect(() => parseResume({ ...data, version: 2 })).toThrow()
        expect(() => parseResume({ ...data, experience: [] })).toThrow()
        expect(() => parseResume(null)).toThrow()
        expect(() => parseResume({ ...data, highlights: ['ok', ''] })).toThrow()
    })
})

describe('vendored resume', () => {
    it('is the Omaha variant', () => {
        expect(location).toContain('Omaha, NE')
    })

    it('has a Markdown copy from the same build', () => {
        expect(markdown).toContain(location)
        for (const entry of experience) expect(markdown).toContain(entry.org)
    })
})
