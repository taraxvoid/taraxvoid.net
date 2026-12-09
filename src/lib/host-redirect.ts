/**
 * Hosts that only redirect to the canonical origin (taraxvoid.net and
 * taraxvoid.dev to taraxvoid.com). Pure, so it is unit-tested; the
 * middleware runs it before resolving a context.
 */
export const hostRedirect = (
    url: URL,
    redirectHosts: readonly string[],
    canonical: string,
): string | null => {
    const host = url.hostname.toLowerCase()
    if (!redirectHosts.includes(host)) return null
    const target = new URL(canonical)
    if (host === target.hostname) return null
    return `${target.origin}${url.pathname}${url.search}`
}
