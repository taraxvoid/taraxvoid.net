/**
 * Content-Security-Policy for public pages (#36), enforced by Astro's
 * `security.csp`: hashes for Astro's own scripts and styles, sent as a header.
 * `cspConfig` goes into astro.config.mjs; what depends on the build or the
 * request is added from Base.astro. Emdash sets its own policy on /_emdash.
 */
import type { AstroUserConfig } from 'astro'
import type { AnalyticsFlags } from './analytics'
import { scriptHash } from './script-hash'
import { themeInitScript } from './theme'

const TURNSTILE = 'https://challenges.cloudflare.com'

export const cspConfig = {
    algorithm: 'SHA-256',
    scriptDirective: {
        resources: ["'self'", TURNSTILE],
        // is:inline scripts aren't hashed by Astro.
        hashes: [await scriptHash(themeInitScript())],
    },
    styleDirective: {
        // Components set style attributes; <style> and stylesheets stay strict.
        resources: [
            { resource: "'self'", kind: 'element' },
            { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
    },
    directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src 'self' ${TURNSTILE}`,
        `frame-src 'self' ${TURNSTILE}`,
        // The Emdash admin previews the site in a frame.
        "frame-ancestors 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ],
} satisfies NonNullable<AstroUserConfig['security']>['csp']

/** posthog-js loads its code from the assets host of PostHog's own cloud. */
const posthogSources = (host: string): string[] => {
    const { origin } = new URL(host)
    const assets = origin.replace(
        /^(https:\/\/(?:us|eu))\.i\.posthog\.com$/,
        '$1-assets.i.posthog.com',
    )
    return [...new Set([origin, assets])]
}

/** What the analytics running on this request need on top of `cspConfig`. */
export function analyticsCsp(flags: AnalyticsFlags, posthogHost: string) {
    const posthog = flags.posthog ? posthogSources(posthogHost) : []
    // https://developers.google.com/tag-platform/security/guides/csp
    const tags = flags.google ? ['https://*.googletagmanager.com'] : []
    const hits = flags.google
        ? [
              'https://*.google-analytics.com',
              'https://*.analytics.google.com',
              ...tags,
          ]
        : []
    const directive = (name: string, sources: string[]) =>
        sources.length ? [`${name} ${sources.join(' ')}`] : []
    return {
        scripts: [...posthog, ...tags],
        directives: [
            ...directive('connect-src', [...posthog, ...hits]),
            ...directive('img-src', hits),
        ],
    }
}

/**
 * The policy for a signed-in editor: Emdash injects its toolbar's inline
 * script and style into the finished page, where no hash can cover them. Hashes
 * go (they would switch 'unsafe-inline' off); every source limit stays.
 */
export function editorCsp(policy: string): string {
    return policy
        .split(';')
        .map((directive) => {
            const [name, ...sources] = directive.trim().split(/\s+/)
            if (!/^(script|style)-src(-elem)?$/.test(name)) return directive
            const kept = sources.filter((s) => !/^'sha(256|384|512)-/.test(s))
            return ` ${[name, ...kept, "'unsafe-inline'"].join(' ')}`
        })
        .join(';')
}
