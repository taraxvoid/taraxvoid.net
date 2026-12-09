import cloudflare from '@astrojs/cloudflare'
import react from '@astrojs/react'
import { d1, r2 } from '@emdash-cms/cloudflare'
import { cloudflareEmail } from '@emdash-cms/cloudflare/plugins'
import { defineConfig } from 'astro/config'
import emdash from 'emdash/astro'
import pkg from './package.json' with { type: 'json' }
import { cspConfig } from './src/lib/csp.ts'
import { newsletterSignup } from './src/plugins/newsletter-signup/descriptor.ts'
import { siteConfig } from './src/site.config.ts'

export default defineConfig({
    output: 'server',
    adapter: cloudflare(),
    // Astro 7 defaults to JSX whitespace rules, which delete the space when a
    // line breaks next to an element or {expression}. Biome rewraps lines, so
    // words ran together. HTML rules keep it.
    compressHTML: true,
    // Public pages only: Emdash sets its own policy on /_emdash (#36).
    security: { csp: cspConfig },
    // No markdown here, and Shiki's inline styles don't suit the policy.
    markdown: { syntaxHighlight: false },
    // URLs the old taraxvoid.net site published (#32), so old links and
    // search-console sitemap registrations keep landing somewhere.
    redirects: {
        // The starter's blog lived at /posts.
        '/posts': { status: 301, destination: '/blog' },
        '/posts/[slug]': { status: 301, destination: '/blog/[slug]' },
        '/activities': { status: 301, destination: '/' },
        '/sitemap-index.xml': { status: 301, destination: '/sitemap.xml' },
    },
    image: {
        layout: 'constrained',
        responsiveStyles: true,
    },
    integrations: [
        react(),
        emdash({
            database: d1({ binding: 'DB', session: 'auto' }),
            storage: r2({ binding: 'MEDIA' }),
            // Sign-in links and invites, over the EMAIL send_email binding.
            plugins: [
                cloudflareEmail({
                    from: { email: siteConfig.mailFrom, name: siteConfig.name },
                    replyTo: siteConfig.contactEmail,
                }),
                // The "Newsletter signup" editor block: offered while the
                // newsletter is on, rendered (as nothing) either way.
                newsletterSignup({ offerBlock: siteConfig.newsletter.enabled }),
            ],
        }),
    ],
    devToolbar: { enabled: false },
    vite: {
        // Shown on the legal pages. CI sets GIT_SHA; local builds say 'dev'.
        define: {
            __BUILD_VERSION__: JSON.stringify(pkg.version),
            __BUILD_DATE__: JSON.stringify(
                new Date().toISOString().slice(0, 10),
            ),
            __BUILD_SHA__: JSON.stringify(
                (process.env.GIT_SHA ?? 'dev').slice(0, 7),
            ),
        },
    },
})
