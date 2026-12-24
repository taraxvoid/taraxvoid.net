import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { brandFiles, drawWord, headerSvg, wordWidth } from '../../src/lib/logo'
import { inlineWordmark } from '../../src/lib/wordmark'

const css = readFileSync('src/styles/dossier.css', 'utf8')

describe('logo files', () => {
    test.each(Object.entries(brandFiles()))(
        '%s matches src/lib/logo.ts (run node scripts/brand.ts)',
        (path, svg) => {
            expect(readFileSync(path, 'utf8')).toBe(svg)
        },
    )

    test('the social card holds the current logo', () => {
        expect(readFileSync('brand/og.svg', 'utf8')).toContain(
            drawWord('txv.sh'),
        )
    })
})

describe('header logo', () => {
    test('passes the wordmark checks', () => {
        expect(inlineWordmark(headerSvg())).toContain('logo-ara')
    })

    // The stylesheet repeats these measurements, so tie them together.
    test('the condensing styles match the letter widths', () => {
        const kept = wordWidth('taraxv') - wordWidth('xv')
        const slide = kept - (wordWidth('txv') - wordWidth('xv'))
        expect(css).toContain(`translateX(-${slide}px)`)
        expect(css).toContain(`* ${wordWidth('taraxvoid') / 100})`)
        expect(css).toContain(`* ${wordWidth('txv') / 100})`)
    })
})

test('facets are left out without a bevel', () => {
    expect(drawWord('txv')).toContain('fill-opacity')
    expect(drawWord('txv', { bevel: false })).not.toContain('fill-opacity')
})
