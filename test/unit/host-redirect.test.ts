import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { hostRedirect } from '../../src/lib/host-redirect'
import { siteConfig } from '../../src/site.config'

const hosts = ['taraxvoid.net', 'taraxvoid.dev']
const canonical = 'https://taraxvoid.com'

test('redirect hosts go to the canonical origin, path and query kept', () => {
    expect(
        hostRedirect(
            new URL('https://taraxvoid.net/resume?x=1'),
            hosts,
            canonical,
        ),
    ).toBe('https://taraxvoid.com/resume?x=1')
    expect(
        hostRedirect(new URL('https://TaraxVoid.dev/'), hosts, canonical),
    ).toBe('https://taraxvoid.com/')
})

test('the canonical host and unknown hosts are left alone', () => {
    expect(
        hostRedirect(new URL('https://taraxvoid.com/x'), hosts, canonical),
    ).toBeNull()
    expect(
        hostRedirect(new URL('http://localhost:4321/'), hosts, canonical),
    ).toBeNull()
    expect(
        hostRedirect(
            new URL('https://taraxvoid.com/'),
            ['taraxvoid.com'],
            canonical,
        ),
    ).toBeNull()
})

// No routes at all means not cut over yet (#32).
test('once there are routes, every redirect host is a Custom Domain', () => {
    const wrangler = JSON.parse(
        readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''),
    )
    if (!wrangler.routes) return
    const domains = wrangler.routes.map((r: { pattern: string }) => r.pattern)
    for (const host of siteConfig.redirectHosts) expect(domains).toContain(host)
})
