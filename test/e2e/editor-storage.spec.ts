import { expect, type Locator, test } from '@playwright/test'

// The admin is a React app: a click that lands before hydration is dropped.
// Retry the whole step until the next screen appears.
async function advance(step: () => Promise<void>, next: Locator) {
    await expect(async () => {
        await step()
        await expect(next).toBeVisible({ timeout: 5_000 })
    }).toPass({ timeout: 90_000 })
}

// Opt-in: `aube run test:e2e:editor`. Completes Emdash's setup wizard on a
// fresh local D1 with a virtual passkey, signs in, and checks the cookies and
// localStorage keys against what the privacy page tells editors and visitors.
// The wizard only runs once per database, so the script wipes .wrangler/state.
test.skip(!process.env.EDITOR_E2E, 'run with `aube run test:e2e:editor`')

test('editor sign-in sets exactly what the privacy page lists; visitors get nothing', async ({
    page,
    context,
}) => {
    test.setTimeout(240_000)

    const cdp = await context.newCDPSession(page)
    await cdp.send('WebAuthn.enable')
    await cdp.send('WebAuthn.addVirtualAuthenticator', {
        options: {
            protocol: 'ctap2',
            transport: 'internal',
            hasResidentKey: true,
            hasUserVerification: true,
            isUserVerified: true,
            automaticPresenceSimulation: true,
        },
    })

    // Set up the site, register a passkey, then sign in with it.
    const button = (name: string | RegExp) => page.getByRole('button', { name })
    await page.goto('/_emdash/admin/setup')
    await page.waitForLoadState('networkidle')
    await advance(async () => {
        const text = page.locator('input[type=text]')
        await text.nth(0).fill('Chantilly Test')
        await text.nth(1).fill('test site')
        await button(/Continue/).click({ timeout: 5_000 })
    }, page.locator('input[type=email]'))
    // The wizard's labels aren't tied to their inputs, so select by type.
    await advance(async () => {
        await page.locator('input[type=email]').fill('editor@example.com')
        await page.locator('input[type=text]').fill('Test Editor')
        await button(/Continue/).click({ timeout: 5_000 })
    }, button('Create passkey'))
    await advance(
        () => button('Create passkey').click({ timeout: 5_000 }),
        button(/Open the dashboard/),
    )
    // The wizard leaves the new admin signed in.
    // A CSS locator: the first-run welcome dialog hides the page from roles.
    const dashboard = page.locator('main h1', { hasText: 'Dashboard' })
    await advance(
        () => button(/Open the dashboard/).click({ timeout: 5_000 }),
        dashboard,
    )
    await page.waitForLoadState('networkidle')
    const fromSetup = (await context.cookies()).map((c) => c.name)

    // Drop that session and sign in with the passkey, as a returning editor.
    await context.clearCookies()
    await page.goto('/_emdash/admin/login')
    await advance(
        () =>
            button(/passkey/i)
                .first()
                .click({ timeout: 5_000 }),
        dashboard,
    )

    // Let the admin and the editing toolbar write whatever they will, with
    // neither the admin's CSP nor the public one (#36) in their way.
    await page.waitForLoadState('networkidle')
    const violations: string[] = []
    page.on('console', (message) => {
        if (message.text().includes('Content Security Policy'))
            violations.push(message.text())
    })
    await page.goto('/_emdash/admin/content/posts')
    await page.waitForLoadState('networkidle')
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    expect(violations).toEqual([])

    const signedIn = (await context.cookies()).map((c) => c.name)
    const cookies = [...new Set([...fromSetup, ...signedIn])].sort()
    const keys = (await page.evaluate(() => Object.keys(localStorage))).sort()
    expect(cookies).toEqual(['__em_d1_bookmark', 'astro-session'])
    expect(keys).toEqual(['emdash-editor', 'emdash-toolbar-labels'])

    // Everything observed is documented on the privacy page.
    await page.goto('/privacy')
    const privacy = await page.locator('main').textContent()
    for (const name of [...cookies, ...keys]) expect(privacy).toContain(name)
    // Session cookies, HttpOnly, as the page says.
    for (const c of await context.cookies()) {
        expect(c.expires).toBe(-1)
        expect(c.httpOnly).toBe(true)
    }

    // Publish an entry, the one way to see the blog with real content.
    const api = async (path: string, data: object) => {
        const response = await page.request.post(
            `/_emdash/api/content/posts${path}`,
            { data, headers: { 'X-EmDash-Request': '1' } },
        )
        expect(response.ok(), await response.text()).toBe(true)
        return (await response.json()).data
    }
    const { item } = await api('', {
        slug: 'first-entry',
        data: {
            title: 'First entry',
            kind: 'snippet',
            summary: 'Lists the largest files.',
            run: 'du -ah . | sort -rh | head',
            run_lang: 'sh',
            content: [
                {
                    _type: 'block',
                    _key: 'a',
                    style: 'normal',
                    markDefs: [{ _type: 'link', _key: 'l', href: '/resume' }],
                    children: [
                        {
                            _type: 'span',
                            _key: 's',
                            text: 'Body',
                            marks: ['l'],
                        },
                    ],
                },
            ],
        },
    })
    await api(`/${item.id}/publish`, {})

    // A visitor to the now set-up site gets no cookies and no storage. The
    // same context, emptied: the sandboxed browser can't open a second one.
    await context.clearCookies()
    await page.evaluate(() => localStorage.clear())
    violations.length = 0
    for (const path of ['/', '/blog', '/blog/first-entry', '/privacy']) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        expect(await context.cookies()).toEqual([])
        expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
    }
    // The visitor's CSP (#36) holds on pages with content in them.
    expect(violations).toEqual([])

    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(
        'Blog',
    )
    await page.goto('/posts/first-entry')
    await expect(page).toHaveURL(/\/blog\/first-entry$/)
    await expect(page.getByRole('main')).toContainText('du -ah')

    const text = async (path: string) => {
        const response = await page.request.get(path)
        expect(response.status(), path).toBe(200)
        return response.text()
    }
    expect(await text('/blog/first-entry.md')).toContain(
        '```sh\ndu -ah . | sort -rh | head\n```',
    )
    expect(await text('/blog/rss.xml')).toMatch(
        /<a href="https?:\/\/[^"]+\/resume">Body<\/a>/,
    )
    expect(await text('/llms.txt')).toContain('/blog/first-entry.md')
    expect(await text('/sitemap-posts.xml')).toContain('/blog/first-entry')
})
