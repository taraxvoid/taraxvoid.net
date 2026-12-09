// Resolves the request's context (src/lib/context.ts) once and puts it on
// Astro.locals.context. Layouts, routes and endpoints read it from there.
import { defineMiddleware } from 'astro:middleware'
import { PREVIEW_COOKIE, previewCookie, resolveContext } from './lib/context'
import { editorCsp } from './lib/csp'
import { hostRedirect } from './lib/host-redirect'
import { securityHeaders } from './lib/security-headers'
import { SITE_CONTEXTS as CONTEXTS } from './lib/site-contexts'
import { siteConfig } from './site.config'

export const onRequest = defineMiddleware(async (ctx, next) => {
    // taraxvoid.net and taraxvoid.dev only redirect to taraxvoid.com.
    const moved = hostRedirect(
        ctx.url,
        siteConfig.redirectHosts,
        siteConfig.url,
    )
    if (moved) {
        return new Response(null, {
            status: 301,
            headers: { Location: moved },
        })
    }
    const resolution = resolveContext(
        ctx.url,
        CONTEXTS,
        ctx.cookies.get(PREVIEW_COOKIE)?.value,
    )
    if (resolution.kind === 'redirect') {
        return new Response(null, {
            status: 308,
            headers: { Location: resolution.location },
        })
    }
    ctx.locals.context = resolution.context
    ctx.locals.contexts = CONTEXTS
    ctx.locals.production = resolution.production
    const response = await next()
    const out = new Response(response.body, response)
    // Security headers on every rendered response (site-specific, #32); a
    // header the route already set (an Emdash CSP, say) wins.
    const https = ctx.url.protocol === 'https:'
    for (const [name, value] of Object.entries(securityHeaders(https))) {
        if (!out.headers.has(name)) out.headers.set(name, value)
    }
    const policy = out.headers.get('Content-Security-Policy')
    if (ctx.locals.user && policy && !ctx.url.pathname.startsWith('/_emdash'))
        out.headers.set('Content-Security-Policy', editorCsp(policy))
    // Every response of a context that keeps out of search, not only HTML.
    if (!resolution.context.indexable)
        out.headers.set('X-Robots-Tag', 'noindex')
    if (resolution.setPreviewCookie) {
        out.headers.append(
            'Set-Cookie',
            previewCookie(resolution.setPreviewCookie, https),
        )
    }
    return out
})
