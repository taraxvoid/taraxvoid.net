import { describe, expect, test } from 'vitest'
import { scriptHash } from '../../src/lib/script-hash'
import { isChallenge, withoutEdgeNoise } from '../e2e/edge'

const BEACON = 'https://static.cloudflareinsights.com/beacon.min.js/v1'
const EDGE = "window.__CF$cv$params={r:'a704f9e80efb299f'};"
const inlineError = async (script: string) =>
    `console: Executing inline script violates the following Content Security Policy directive 'script-src 'self''. Either the 'unsafe-inline' keyword, a hash ('${await scriptHash(script)}'), or a nonce ('nonce-...') is required to enable inline execution. The action has been blocked.`

describe('withoutEdgeNoise', () => {
    test("drops the beacon and Cloudflare's inline script", async () => {
        const problems = [
            `failed: ${BEACON}`,
            `console: Loading the script '${BEACON}' violates the following Content Security Policy directive`,
            await inlineError(EDGE),
        ]
        expect(await withoutEdgeNoise(problems, [EDGE])).toEqual([])
    })

    test('keeps a blocked inline script of our own', async () => {
        const problems = [await inlineError('ours()')]
        expect(await withoutEdgeNoise(problems, [EDGE, 'ours()'])).toEqual(
            problems,
        )
    })

    test('keeps other failures', async () => {
        const problems = [
            'failed: https://taraxvoid.com/a.js',
            'pageerror: boom',
            `console: Loading the script 'https://evil.example/' violates ${BEACON}`,
        ]
        expect(await withoutEdgeNoise(problems, [EDGE])).toEqual(problems)
    })
})

test('isChallenge reads cf-mitigated, not the status', () => {
    expect(isChallenge({ 'cf-mitigated': 'challenge' })).toBe(true)
    expect(isChallenge({ server: 'cloudflare' })).toBe(false)
})
