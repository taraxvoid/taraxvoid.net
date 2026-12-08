import { execSync } from 'node:child_process'
import cloudflare from '@astrojs/cloudflare'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// Resolved here (plain Node) because page frontmatter runs in the workerd
// runner, which has no child_process.
let gitSha = ''
try {
    gitSha = execSync('git rev-parse HEAD', {
        stdio: ['ignore', 'pipe', 'ignore'],
    })
        .toString()
        .trim()
} catch {
    // no git context at build time (e.g. a source tarball); keep the fallback
}

const gitRev = gitSha ? gitSha.slice(0, 7) : 'unknown'

export default defineConfig({
    site: 'https://taraxvoid.net',
    output: 'static',
    security: {
        // Hash-based CSP, emitted as a <meta> on each page. Directives a meta
        // tag cannot carry (frame-ancestors) live in public/_headers.
        csp: {
            algorithm: 'SHA-256',
            scriptDirective: {
                resources: [
                    "'self'",
                    // Turnstile, and Cloudflare's web analytics beacon.
                    'https://challenges.cloudflare.com',
                    'https://static.cloudflareinsights.com',
                ],
            },
            styleDirective: {
                // The pages and the contact script set style attributes.
                resources: [
                    "'self'",
                    { resource: "'unsafe-inline'", kind: 'attribute' },
                ],
            },
            directives: [
                "default-src 'self'",
                "img-src 'self' data:",
                "font-src 'self'",
                "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com",
                'frame-src https://challenges.cloudflare.com',
                "object-src 'none'",
                "base-uri 'self'",
                "form-action 'self'",
            ],
        },
    },
    prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
    vite: {
        define: {
            __GIT_REV__: JSON.stringify(gitRev),
            __GIT_SHA__: JSON.stringify(gitSha),
        },
        plugins: [tailwindcss()],
        optimizeDeps: {
            // Missing from the adapter's prebundle list; discovering them late
            // triggers a mid-startup re-optimize that crashes the dev runner.
            include: ['astro/app/manifest', 'astro/logger/json'],
        },
    },
    redirects: { '/contact': '/#contact', '/activities': '/' },
    integrations: [sitemap()],
    adapter: cloudflare({
        imageService: 'passthrough',
    }),
})
