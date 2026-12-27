/**
 * What Cloudflare's edge adds to a deployed site: scripts it injects into the
 * page (blocked by our CSP, on purpose) and bot challenges. Smoke tests run
 * from a datacenter against the live site and must not fail over these. A
 * local build never has them, so nothing is tolerated there.
 */
import { scriptHash } from '../../src/lib/script-hash'

/** Set when the suite runs against a deployed site (ci.yml smoke tests). */
export const deployed = Boolean(process.env.PLAYWRIGHT_BASE_URL)

const BEACON = 'https://static.cloudflareinsights.com/'

/** Drops the problems caused by the edge's scripts; keeps every other one. */
export async function withoutEdgeNoise(
    problems: string[],
    inlineScripts: string[],
): Promise<string[]> {
    // The CSP error for an inline script names only its hash.
    const hashes = await Promise.all(
        inlineScripts
            .filter((s) => s.startsWith('window.__CF$cv$params='))
            .map(scriptHash),
    )
    return problems.filter(
        (p) =>
            !p.startsWith(`failed: ${BEACON}`) &&
            !p.startsWith(`console: Loading the script '${BEACON}`) &&
            !(
                p.startsWith('console: Executing inline script violates') &&
                hashes.some((h) => p.includes(`a hash ('${h}')`))
            ),
    )
}

/** Cloudflare marks every challenge page with this header. */
export const isChallenge = (headers: Record<string, string>): boolean =>
    headers['cf-mitigated'] === 'challenge'
