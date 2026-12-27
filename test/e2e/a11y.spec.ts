import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, paths, test } from './fixtures'

// Full default rule set (WCAG A/AA plus best practices).

// Axe must not sample colors halfway through a fade. A transition that is
// replaced before it ends rejects, which is as good as finished.
const settled = (page: Page) =>
    page.evaluate(() =>
        Promise.allSettled(
            document
                .getAnimations()
                .filter((a) => a instanceof CSSTransition)
                .map((a) => a.finished),
        ),
    )

for (const scheme of ['light', 'dark'] as const) {
    test.describe(`${scheme} scheme`, () => {
        test.use({ colorScheme: scheme })

        for (const path of paths) {
            test(`${path} has no axe violations`, async ({ page }) => {
                await page.goto(path)
                const { violations } = await new AxeBuilder({ page }).analyze()
                expect(
                    violations.flatMap((v) =>
                        v.nodes.map(
                            (n) =>
                                `${v.id} @ ${n.target.join(' ')}: ${n.any[0]?.message ?? v.help}`,
                        ),
                    ),
                ).toEqual([])
            })
        }
    })
}

test.describe('interactive states', () => {
    test.use({ colorScheme: 'light' })

    test('an explicit dark choice on a light browser has no violations', async ({
        page,
    }) => {
        await page.goto('/privacy')
        await page.getByRole('button', { name: 'Switch to dark theme' }).click()
        await settled(page)
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations.map((v) => v.id)).toEqual([])
    })

    test('the reopened consent banner has no violations', async ({ page }) => {
        test.skip(
            !process.env.PUBLIC_GA_MEASUREMENT_ID,
            'needs a Google tag build',
        )
        await page.goto('/')
        await page.getByRole('button', { name: 'Decline', exact: true }).click()
        await page.getByRole('button', { name: 'Cookie settings' }).click()
        await expect(
            page.getByRole('region', { name: 'Analytics cookies' }),
        ).toBeVisible()
        // The click scrolled to the footer, so the header is condensing, and
        // may not have started yet: retry until its fade is over.
        await expect
            .poll(async () => {
                await settled(page)
                const { violations } = await new AxeBuilder({ page }).analyze()
                return violations.map((v) => v.id)
            })
            .toEqual([])
    })
})
