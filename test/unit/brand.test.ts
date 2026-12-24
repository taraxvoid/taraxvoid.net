import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { brandFiles } from '../../scripts/build-brand'
import { inlineWordmark } from '../../src/lib/wordmark'
import { siteConfig } from '../../src/site.config'

const read = (path: string) =>
    readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

describe('brand files', () => {
    // To write them after a change: see brand/README.md.
    it.each(brandFiles())(
        '%s matches scripts/build-brand.ts',
        async (path, content) => {
            await expect(content).toMatchFileSnapshot(`../../${path}`)
        },
    )
})

describe('header logo', () => {
    const { logo } = siteConfig.header

    it('has parts the header can inline', () => {
        for (const { src } of logo) {
            expect(inlineWordmark(read(src.slice(1)))).toMatch(/^<svg/)
        }
    })

    it('reads taraxvoid, and txv once folded', () => {
        const letters = (parts: typeof logo) =>
            parts.map(({ src }) => src.replace(/.*\/|\.svg$/g, '')).join('')
        expect(letters(logo)).toBe('taraxvoid')
        expect(letters(logo.filter(({ fold }) => !fold))).toBe('txv')
    })
})
