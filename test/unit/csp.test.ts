import { describe, expect, test } from 'vitest'
import { analyticsCsp, cspConfig, editorCsp } from '../../src/lib/csp'
import { scriptHash } from '../../src/lib/script-hash'
import { themeInitScript } from '../../src/lib/theme'

const HOST = 'https://us.i.posthog.com'

describe('cspConfig', () => {
    test('keeps scripts to this origin and Turnstile', () => {
        expect(cspConfig.scriptDirective.resources).toEqual([
            "'self'",
            'https://challenges.cloudflare.com',
        ])
    })

    test('allows the inline theme script', async () => {
        expect(cspConfig.scriptDirective.hashes).toContain(
            await scriptHash(themeInitScript()),
        )
    })

    test('lets only this origin frame the site', () => {
        expect(cspConfig.directives).toContain("frame-ancestors 'self'")
    })
})

describe('analyticsCsp', () => {
    test('adds nothing without analytics', () => {
        expect(analyticsCsp({ posthog: false, google: false }, HOST)).toEqual({
            scripts: [],
            directives: [],
        })
    })

    test('allows PostHog and its assets host', () => {
        const csp = analyticsCsp({ posthog: true, google: false }, HOST)
        const both = [HOST, 'https://us-assets.i.posthog.com']
        expect(csp.scripts).toEqual(both)
        expect(csp.directives).toEqual([`connect-src ${both.join(' ')}`])
    })

    test('allows a proxied PostHog host as it is', () => {
        const csp = analyticsCsp(
            { posthog: true, google: false },
            'https://e.example.com/ingest',
        )
        expect(csp.scripts).toEqual(['https://e.example.com'])
    })

    test('allows the Google tag only where it can load', () => {
        const csp = analyticsCsp({ posthog: false, google: true }, HOST)
        expect(csp.scripts).toEqual(['https://*.googletagmanager.com'])
        expect(csp.directives.join(';')).toContain(
            'https://*.google-analytics.com',
        )
        expect(csp.directives.join(';')).not.toContain('posthog')
    })
})

describe('scriptHash', () => {
    test('is the base64 SHA-256 of the text', async () => {
        expect(await scriptHash('')).toBe(
            'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
        )
    })
})

describe('editorCsp', () => {
    const policy =
        "default-src 'self';frame-ancestors 'self'; script-src 'self' 'sha256-a+b/c='; style-src 'self' 'sha256-d='; style-src-attr 'unsafe-inline';"
    const relaxed = editorCsp(policy)

    test('allows inline script and style in place of hashes', () => {
        expect(relaxed).toContain("script-src 'self' 'unsafe-inline';")
        expect(relaxed).toContain("style-src 'self' 'unsafe-inline';")
        expect(relaxed).not.toContain('sha256')
    })

    test('leaves the other directives alone', () => {
        expect(relaxed).toContain("default-src 'self';frame-ancestors 'self';")
        expect(relaxed).toContain("style-src-attr 'unsafe-inline';")
    })
})
