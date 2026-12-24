import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { resume } from '../../src/data/resume'
import data from '../../src/data/resume.json'
import { bayResume } from '../../src/data/resume-bay'
import bayData from '../../src/data/resume-bay.json'
import { parseResume } from '../../src/lib/resume-parse'

const read = (path: string) =>
    readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8')

const variants = [
    {
        name: 'Omaha',
        place: 'Omaha, NE',
        resume,
        data,
        markdown: read('resume.md'),
    },
    {
        name: 'Bay Area',
        place: 'San Francisco Bay Area',
        resume: bayResume,
        data: bayData,
        markdown: read('resume/bay.md'),
    },
]

// Personal contact details that must never appear in the vendored resume.
// Unanchored so they match inside larger blocks of text.
const FORBIDDEN = {
    email: /[^\s@]+@[^\s@]+\.[^\s@]+/,
    phone: /(?<!\d)(?:\+\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/,
    // US state code followed by a ZIP, e.g. "CA 94551" or "CA, 94551-1234"
    stateZip: /\b[A-Z]{2},?\s+\d{5}(?:-\d{4})?\b/,
} as const

describe.each(variants)(
    'vendored $name resume stays redacted',
    ({ data, markdown }) => {
        const haystack = `${JSON.stringify(data)}\n${markdown}`

        for (const [name, pattern] of Object.entries(FORBIDDEN)) {
            it(`never contains a ${name}`, () => {
                expect(haystack).not.toMatch(pattern)
            })
        }
    },
)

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

describe.each(variants)(
    'vendored $name resume',
    ({ place, resume: { location, experience }, markdown }) => {
        it('is the right variant', () => {
            expect(location).toContain(place)
        })

        it('has a Markdown copy from the same build', () => {
            expect(markdown).toContain(location)
            for (const entry of experience)
                expect(markdown).toContain(entry.org)
        })
    },
)
