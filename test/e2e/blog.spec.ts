import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

// The e2e database has nothing published, so the real routes show the hidden
// state and /e2e/blog (src/pages/e2e/blog.astro) shows the templates.

test('the blog stays hidden until something is published', async ({
    page,
    request,
}) => {
    for (const path of ['/blog', '/blog/nothing', '/blog/rss.xml']) {
        expect((await request.get(path)).status(), path).toBe(404)
    }
    expect((await request.get('/blog/nothing.md')).status()).toBe(404)
    await page.goto('/')
    await expect(
        page.getByRole('navigation').getByRole('link', { name: 'Blog' }),
    ).toHaveCount(0)
    const llms = await (await request.get('/llms.txt')).text()
    expect(llms).not.toContain('/blog')
})

test('the old /posts addresses move to /blog', async ({ request }) => {
    for (const [from, to] of [
        ['/posts', '/blog'],
        ['/posts/hello', '/blog/hello'],
    ]) {
        const res = await request.get(from, { maxRedirects: 0 })
        expect(res.status()).toBe(301)
        expect(res.headers().location).toBe(to)
    }
})

for (const scheme of ['light', 'dark'] as const) {
    test.describe(`${scheme} scheme`, () => {
        test.use({ colorScheme: scheme })
        for (const path of ['/e2e/blog', '/e2e/blog?view=entry']) {
            test(`${path} has no accessibility violations`, async ({
                page,
            }) => {
                await page.goto(path)
                const { violations } = await new AxeBuilder({ page }).analyze()
                expect(violations.map((v) => v.id)).toEqual([])
            })
        }
    })
}

test('entries are grouped by month and can be filtered', async ({ page }) => {
    await page.goto('/e2e/blog')
    const main = page.locator('main')
    await expect(main.getByRole('heading', { level: 2 })).toHaveText([
        'December 2026',
        'November 2026',
    ])
    await page.goto('/e2e/blog?kind=post')
    await expect(main.getByRole('heading', { level: 3 })).toHaveText([
        'A sample post',
    ])
})

test('a link has no space before the punctuation after it', async ({
    page,
}) => {
    await page.goto('/e2e/blog?view=entry')
    const html = await page.locator('.blog-body a').evaluate((a) => ({
        text: a.textContent,
        next: a.nextSibling?.textContent,
    }))
    expect(html.text).toBe('a link')
    expect(html.next).toMatch(/^\./)
})

test('Copy puts the command on the clipboard', async ({ page }) => {
    // A stand-in clipboard: reading the real one needs a permission.
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: {
                writeText: async (text: string) => {
                    document.body.dataset.copied = text
                },
            },
        })
    })
    await page.goto('/e2e/blog?view=entry')
    await page.getByRole('button', { name: 'Copy' }).click()
    await expect(page.locator('body')).toHaveAttribute(
        'data-copied',
        /^fd --type file .* head -n 10$/,
    )
    await expect(page.getByRole('status')).toHaveText('Copied')
})

test('no sideways scroll on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    for (const path of ['/e2e/blog', '/e2e/blog?view=entry']) {
        await page.goto(path)
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(overflow, path).toBeLessThanOrEqual(0)
    }
})

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('the command is readable and there is no dead button', async ({
        page,
    }) => {
        await page.goto('/e2e/blog?view=entry')
        await expect(page.locator('pre')).toContainText('fd --type file')
        await expect(page.getByRole('button', { name: 'Copy' })).toBeHidden()
    })
})
