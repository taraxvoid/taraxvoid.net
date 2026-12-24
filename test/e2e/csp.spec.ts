import type { Page } from '@playwright/test'
import { expect, paths, test } from './fixtures'

// The policy from src/lib/csp.ts, as a built Worker serves it (#36).

async function recordViolations(page: Page) {
    const violations: string[] = []
    await page.exposeFunction('reportViolation', (v: string) =>
        violations.push(v),
    )
    await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
            // biome-ignore lint/suspicious/noExplicitAny: test-only binding
            ;(window as any).reportViolation(
                `${e.violatedDirective} ${e.blockedURI} ${e.sample}`,
            )
        })
    })
    return violations
}

for (const path of paths) {
    test(`${path} runs under the policy without violations`, async ({
        page,
    }) => {
        const violations = await recordViolations(page)
        const response = await page.goto(path)
        await page.waitForLoadState('networkidle')

        const policy = response?.headers()['content-security-policy'] ?? ''
        expect(policy).toContain("default-src 'self'")
        expect(policy).toMatch(/script-src [^;]*'sha256-/)
        expect(policy).toContain("frame-ancestors 'self'")
        expect(violations).toEqual([])
    })
}

test('the inline theme script is allowed by its hash', async ({ page }) => {
    const violations = await recordViolations(page)
    await page.addInitScript(() => localStorage.setItem('theme', 'dark'))
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(violations).toEqual([])
})

test('an inline script the policy does not know is blocked', async ({
    page,
}) => {
    const violations = await recordViolations(page)
    await page.goto('/')
    await page.evaluate(() => {
        const script = document.createElement('script')
        script.textContent = 'window.injected = true'
        document.body.append(script)
    })
    await expect.poll(() => violations.length).toBeGreaterThan(0)
    expect(await page.evaluate(() => 'injected' in window)).toBe(false)
})
